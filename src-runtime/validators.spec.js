import {validateType} from './validateType.js';
import {validators, recurse} from './validators.js';
import {lookupGlobalConstructor} from './lookupGlobalConstructor.js';
const warn = () => undefined;
class Float32ArraySub extends Float32Array {}
// Every validator is registered in the dispatch table.
function testTableComplete() {
  for (const key of ['validateType', 'validateCondition', 'validateObject', 'validateRecord', 'validateReference', 'validateMap', 'validateMapping', 'validateArray', 'validateIntersection', 'validateIndexedAccess', 'validateKeyof', 'validateUnion', 'validateSet', 'validateTemplateLiteral', 'validateTuple', 'validateTypeof', 'validateNumber', 'validatePromise', 'validateArrayLike', 'validateTypedef', 'validateString', 'validateBoolean', 'validateNull', 'validateUndefined', 'validateSymbol', 'validateBigint', 'validateVoid', 'materializeMapping', 'evaluateCondition', 'decideIfEquals', 'lookupGlobalConstructor', 'validateIArguments', 'validateGlobalConstructor', 'validateArrayLikeSparse']) {
    if (typeof validators[key] !== 'function') {
      return false;
    }
  }
  return true;
}
// A userland override takes effect immediately through the table.
function testOverrideTakesEffect() {
  // Precise userland override (the precise version of the old
  // `typedefs['reference'] = 'any'` nuke): dispatch reads the table live.
  const orig = validators.validateReference;
  let calls = 0;
  validators.validateReference = (value, expect, loc, name, critical, warn, depth) => {
    calls++;
    return true;
  };
  let ret;
  try {
    ret = validateType(
      [1, 2, '3'],
      {
        type: 'reference',
        name: 'ArrayLike',
        args: ['number'],
      },
      'loc',
      'name',
      true,
      warn,
      0,
    );
  } finally {
    validators.validateReference = orig;
  }
  return ret === true && calls === 1;
}
// Restoring the override brings back real validation.
function testOverrideRestored() {
  // After restore, real validation is back (invalid element fails).
  const arrayLike = {
    type: 'reference',
    name: 'ArrayLike',
    args: ['number'],
  };
  const invalid = [1, 2, '3'];
  return validateType(invalid, arrayLike, 'loc', 'name', true, warn, 0) === false;
}
// Recursing without registration throws a helpful error.
function testRecurseGuard() {
  // Without registration: helpful error instead of a bare TypeError.
  const orig = validators.validateType;
  validators.validateType = undefined;
  let threw = null;
  try {
    validateType([1], {
      type: 'array',
      elementType: 'number',
    }, 'loc', 'name', true, warn, 0);
  } catch (e) {
    threw = e;
  } finally {
    validators.validateType = orig;
  }
  return threw instanceof Error && /not registered/.test(threw.message);
}
// The recursion entry behaves exactly like validateType.
function testRecurseMatchesValidateType() {
  // The recursion entry behaves like validateType itself.
  if (!recurse(1, 'number', 'loc', 'name', true, warn, 0)) {
    return false;
  }
  if (recurse('1', 'number', 'loc', 'name', true, warn, 0)) {
    return false;
  }
  return true;
}
// Primitive validators are overridable through the table, like validateNumber.
function testPrimitiveOverrideTakesEffect() {
  const keyByType = {
    string: 'validateString',
    boolean: 'validateBoolean',
    null: 'validateNull',
    undefined: 'validateUndefined',
    symbol: 'validateSymbol',
    bigint: 'validateBigint',
    void: 'validateVoid',
  };
  const cases = [
    ['string', 'hi', 1],
    ['boolean', true, 1],
    ['null', null, 0],
    ['undefined', undefined, 0],
    ['symbol', Symbol('s'), 0],
    ['bigint', 1n, 1],
    ['void', undefined, 0],
  ];
  for (const [type, good, bad] of cases) {
    const orig = validators[keyByType[type]];
    if (typeof orig !== 'function') {
      return false;
    }
    let calls = 0;
    validators[keyByType[type]] = () => {
      calls++;
      return true;
    };
    let ret;
    try {
      ret = validateType(bad, type, 'loc', 'name', true, warn, 0);
    } finally {
      validators[keyByType[type]] = orig;
    }
    if (ret !== true || calls !== 1) {
      return false;
    }
    // Restored validator still accepts good values and rejects bad ones.
    if (!validateType(good, type, 'loc', 'name', true, warn, 0)) {
      return false;
    }
    if (validateType(bad, type, 'loc', 'name', true, warn, 0)) {
      return false;
    }
  }
  return true;
}
// The global-constructor lookup is overridable through the table, e.g. to
// bisect a resolution-related false positive without rebuilding.
function testLookupOverrideTakesEffect() {
  // Blinded lookup: an unregistered subclass no longer resolves and fails.
  validators.lookupGlobalConstructor = () => undefined;
  let blind;
  try {
    blind = validateType(new Float32ArraySub(), 'Float32Array', 'loc', 'name', true, warn, 0);
  } finally {
    validators.lookupGlobalConstructor = lookupGlobalConstructor;
  }
  if (blind !== false) {
    return false;
  }
  // Restored lookup resolves again (subclass passes).
  return validateType(new Float32ArraySub(), 'Float32Array', 'loc', 'name', true, warn, 0) === true;
}
// No inline environment read may reopen a blinded lookup: a subclass of
// a window-only constructor passes at baseline but fails once the table
// is blinded. The exact-name rung cannot save it (own name differs), the
// registry has no entry, and the chain walk is gated for platform names.
function testBlindedWindowStaysClosed() {
  const holder = {
    OnlyOnWindow: class OnlyOnWindow {},
  };
  class Sub extends holder.OnlyOnWindow {}
  const scope = globalThis;
  const hadWindow = 'window' in scope;
  const prevWindow = scope.window;
  scope.window = holder;
  let baseline;
  let blinded;
  try {
    baseline = validateType(new Sub(), 'OnlyOnWindow', 'loc', 'name', true, warn, 0);
    validators.lookupGlobalConstructor = () => undefined;
    try {
      blinded = validateType(new Sub(), 'OnlyOnWindow', 'loc', 'name', true, warn, 0);
    } finally {
      validators.lookupGlobalConstructor = lookupGlobalConstructor;
    }
  } finally {
    if (hadWindow) {
      scope.window = prevWindow;
    } else {
      delete scope.window;
    }
  }
  return baseline === true && blinded === false;
}
export const tests = [
  testTableComplete,
  testOverrideTakesEffect,
  testOverrideRestored,
  testLookupOverrideTakesEffect,
  testBlindedWindowStaysClosed,
  testRecurseGuard,
  testRecurseMatchesValidateType,
  testPrimitiveOverrideTakesEffect,
];
