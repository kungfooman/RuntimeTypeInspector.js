import {validateType} from './validateType.js';
import {evaluateCondition, resolveForExtends} from './evaluateCondition.js';
import {inspectTypeWithTemplates} from './inspectTypeWithTemplates.js';
import {registerTypedef, typedefs} from './registerTypedef.js';
import {registerClass, classes} from './registerClass.js';
import {expandType} from '../src-transpiler/expandType.js';
const warn = () => undefined;
function clearTypedefs() {
  Object.keys(typedefs).forEach((_) => delete typedefs[_]);
}
/**
 * Decidable true branch validates against the true type.
 * @returns {boolean} True when documented behavior holds.
 */
function testTrueBranch() {
  clearTypedefs();
  const expect = expandType('"a" extends string ? number : boolean');
  if (!validateType(1, expect, 'loc', 'name', true, warn, 0)) {
    return false;
  }
  if (validateType('x', expect, 'loc', 'name', true, warn, 0)) {
    return false;
  }
  return true;
}
/**
 * Decidable false branch validates against the false type.
 * @returns {boolean} True when documented behavior holds.
 */
function testFalseBranch() {
  clearTypedefs();
  const expect = expandType('1 extends string ? number : boolean');
  if (!validateType(true, expect, 'loc', 'name', true, warn, 0)) {
    return false;
  }
  if (validateType(1, expect, 'loc', 'name', true, warn, 0)) {
    return false;
  }
  return true;
}
/**
 * Undecidable conditions (unbound variables) fail closed with a warning.
 * @returns {boolean} True when documented behavior holds.
 */
function testUndecidableFailsClosed() {
  clearTypedefs();
  const expect = expandType('K extends string ? number : boolean');
  const warnings = [];
  const ret = validateType(1, expect, 'loc', 'name', true, (...args) => warnings.push(args[0]), 0);
  if (ret !== false || !warnings.length) {
    return false;
  }
  return true;
}
/**
 * OverridesOf shape: template substitution decides the branch per call.
 * @returns {boolean} True when documented behavior holds.
 */
function testOverridesOf() {
  clearTypedefs();
  registerTypedef(
    'Overrides',
    {
      type: 'object',
      properties: {
        a: {
          type: 'object',
          properties: {
            x: 'number',
          },
        },
      },
    },
  );
  const expect = () => expandType('K extends keyof Overrides ? Overrides[K] : {}');
  const rightValue = {
    x: 1,
  };
  const passesRight = inspectTypeWithTemplates(rightValue, expect(), 'loc', 'name', {
    K: '"a"',
  });
  const otherValue = {
    anything: 1,
  };
  const passesOther = inspectTypeWithTemplates(otherValue, expect(), 'loc', 'name', {
    K: '"b"',
  });
  const wrongValue = {
    x: 'nope',
  };
  const acceptsWrong = inspectTypeWithTemplates(wrongValue, expect(), 'loc', 'name', {
    K: '"a"',
  });
  if (passesRight === false || passesOther === false || acceptsWrong) {
    return false;
  }
  return true;
}
/**
 * Template literal targets: single interpolation decides literally.
 * @returns {boolean} True when documented behavior holds.
 */
function testTemplateTarget() {
  clearTypedefs();
  if (!validateType(1, expandType('`_x` extends `_${string}` ? number : boolean'), 'loc', 'name', true, warn, 0)) { // eslint-disable-line no-template-curly-in-string
    return false;
  }
  if (validateType(1, expandType('`x` extends `_${string}` ? number : boolean'), 'loc', 'name', true, warn, 0)) { // eslint-disable-line no-template-curly-in-string
    return false;
  }
  if (!validateType('s', expandType('"ab" extends `a${"b"}` ? string : number'), 'loc', 'name', true, warn, 0)) { // eslint-disable-line no-template-curly-in-string
    return false;
  }
  return true;
}
/**
 * Intersection targets decide by conjunction: every member must extend it.
 * Bare `{}` accepts non-nullish checks like TS, so `"a" extends string & {}`
 * decides true while `1` fails on the `string` member.
 * @returns {boolean} True when documented behavior holds.
 */
function testIntersectionTarget() {
  clearTypedefs();
  if (evaluateCondition('"a"', expandType('string & {}'), warn) !== true) {
    return false;
  }
  if (evaluateCondition(1, expandType('string & {}'), warn) !== false) {
    return false;
  }
  const expect = expandType('"a" extends string & ("a" | "b") ? number : boolean');
  if (!validateType(1, expect, 'loc', 'name', true, warn, 0)) {
    return false;
  }
  if (validateType(1, expandType('"c" extends string & ("a" | "b") ? number : boolean'), 'loc', 'name', true, warn, 0)) {
    return false;
  }
  return true;
}
/**
 * Intersection targets keep scanning past undecidable members: a later
 * definitive `false` still decides the whole check `false` (member order
 * matters — the undecidable one comes first here).
 * @returns {boolean} True when documented behavior holds.
 */
function testIntersectionTargetSkipsUndecidable() {
  clearTypedefs();
  const decided = {
    type: 'intersection',
    members: ['Foo', '"b"'],
  };
  if (evaluateCondition('"a"', decided, warn) !== false) {
    return false;
  }
  const open = {
    type: 'intersection',
    members: ['Foo', 'Bar'],
  };
  if (evaluateCondition('"a"', open, warn) !== undefined) {
    return false;
  }
  return true;
}
/**
 * Intersection checks decide by disjunction: either member suffices.
 * @returns {boolean} True when documented behavior holds.
 */
function testIntersectionCheck() {
  clearTypedefs();
  if (!validateType(1, expandType('("a" & string) extends string ? number : boolean'), 'loc', 'name', true, warn, 0)) {
    return false;
  }
  return true;
}
/**
 * `keyof` targets read key names first: literals match their keys.
 * @returns {boolean} True when documented behavior holds.
 */
function testKeyofTarget() {
  clearTypedefs();
  registerTypedef('Box', {
    type: 'object',
    properties: {
      a: 'number',
      b: 'string',
    },
  });
  if (evaluateCondition('"a"', expandType('keyof Box'), warn) !== true) {
    return false;
  }
  if (evaluateCondition('"z"', expandType('keyof Box'), warn) !== false) {
    return false;
  }
  return true;
}
/**
 * Engine-shaped `ComponentName` condition: `"render" extends
 * keyof ComponentMap & string` decides true through the remapped mapping,
 * non-components decide false. Unique class names avoid the shared registry.
 * @returns {boolean} True when documented behavior holds.
 */
function testComponentNameCondition() {
  clearTypedefs();
  class CondComponent {}
  class CondRender extends CondComponent {}
  class CondLight extends CondComponent {}
  registerClass(CondComponent);
  registerClass(CondRender);
  registerClass(CondLight);
  registerTypedef(
    'CondEntity',
    {
      type: 'object',
      properties: {
        render: 'CondRender',
        light: 'CondLight',
        name: 'string',
      },
    },
  );
  registerTypedef('CondMap', expandType('{[K in keyof CondEntity as NonNullable<CondEntity[K]> extends CondComponent ? K : never]: NonNullable<CondEntity[K]>}'));
  registerTypedef('CondName', expandType('keyof CondMap & string'));
  try {
    if (evaluateCondition('"render"', 'CondName', warn) !== true) {
      return false;
    }
    if (evaluateCondition('"name"', 'CondName', warn) !== false) {
      return false;
    }
    if (evaluateCondition('"nope"', 'CondName', warn) !== false) {
      return false;
    }
    if (evaluateCondition(42, 'CondName', warn) !== false) {
      return false;
    }
    return true;
  } finally {
    delete classes.CondComponent;
    delete classes.CondRender;
    delete classes.CondLight;
  }
}
/**
 * Missing indexed-access key is undecidable, not false: resolving
 * `C['nope']` yields undefined, so the condition fails closed with a
 * warning instead of validating against the false branch.
 * @returns {boolean} True when documented behavior holds.
 */
function testMissingIndexedAccessKeyFailsClosed() {
  clearTypedefs();
  registerTypedef('MissBox', {
    type: 'object',
    properties: {
      kept: 'number',
    },
  });
  const check = {
    type: 'indexedAccess',
    object: 'MissBox',
    index: '"nope"',
  };
  const resolved = resolveForExtends(check, warn);
  if (resolved !== undefined) {
    return false;
  }
  const expect = {
    type: 'condition',
    checkType: check,
    extendsType: 'number',
    trueType: 'number',
    falseType: 'string',
  };
  const warnings = [];
  const ret = validateType(1, expect, 'loc', 'name', true, (...args) => warnings.push(args[0]), 0);
  if (ret !== false || !warnings.length) {
    return false;
  }
  return true;
}
/**
 * Bare runtime class without a harvested typedef: the loop must take the
 * class branch (`mergedClassShape` over the prototype) instead of falling
 * through to undefined. Unique name avoids the shared registry.
 * @returns {boolean} True when documented behavior holds.
 */
function testBareRuntimeClassIndexedAccess() {
  clearTypedefs();
  class BareProbe {}
  Object.defineProperty(BareProbe, 'name', {
    value: 'BareRuntimeProbe',
  });
  BareProbe.prototype.probeMethod = function () {};
  registerClass(BareProbe);
  try {
    if ('BareRuntimeProbe' in typedefs) {
      return false;
    }
    const check = {
      type: 'indexedAccess',
      object: 'BareRuntimeProbe',
      index: '"probeMethod"',
    };
    if (resolveForExtends(check, warn) !== 'Function') {
      return false;
    }
    return true;
  } finally {
    delete classes.BareRuntimeProbe;
  }
}
/**
 * Boolean literal conditions decide (issue: `T extends true ? …` with a
 * pinned boolean `T` failed closed on both branches, flagging valid calls
 * like `logData(false, "Single Error")`).
 * @returns {boolean} True when documented behavior holds.
 */
function testBooleanLiteralCondition() {
  clearTypedefs();
  if (evaluateCondition(false, true, warn) !== false) {
    return false;
  }
  if (evaluateCondition(true, true, warn) !== true) {
    return false;
  }
  if (evaluateCondition(true, false, warn) !== false) {
    return false;
  }
  if (evaluateCondition(false, 'boolean', warn) !== true) {
    return false;
  }
  if (evaluateCondition(1, 2, warn) !== false) {
    return false;
  }
  if (evaluateCondition(1, 1, warn) !== true) {
    return false;
  }
  if (evaluateCondition('"a"', true, warn) !== false) {
    return false;
  }
  // End to end: substituted `T extends true ? string[] : string`.
  const verbose = {
    type: 'condition',
    checkType: true,
    extendsType: true,
    trueType: expandType('string[]'),
    falseType: 'string',
  };
  const quiet = {
    type: 'condition',
    checkType: false,
    extendsType: true,
    trueType: expandType('string[]'),
    falseType: 'string',
  };
  if (!validateType(['Error 1', 'Error 2'], verbose, 'loc', 'payload', true, warn, 0)) {
    return false;
  }
  if (validateType('Single Error', verbose, 'loc', 'payload', true, warn, 0)) {
    return false;
  }
  if (!validateType('Single Error', quiet, 'loc', 'payload', true, warn, 0)) {
    return false;
  }
  if (validateType(['Error 1'], quiet, 'loc', 'payload', true, warn, 0)) {
    return false;
  }
  return true;
}
// We want: an intersection to pass the bound `object`, because only a member
// that surely fails may decide, and an object against `object` stays open.
function testIntersectionAgainstObject() {
  clearTypedefs();
  const decide = (type, bound) => evaluateCondition(expandType(type), expandType(bound), warn);
  return decide('{a: 1} & {b?: 1}', 'object') !== false && decide('"a" & string', 'number') === false;
}
export const tests = [
  testIntersectionAgainstObject,
  testBooleanLiteralCondition,
  testMissingIndexedAccessKeyFailsClosed,
  testBareRuntimeClassIndexedAccess,
  testTrueBranch,
  testFalseBranch,
  testUndecidableFailsClosed,
  testTemplateTarget,
  testOverridesOf,
  testIntersectionTarget,
  testIntersectionTargetSkipsUndecidable,
  testIntersectionCheck,
  testKeyofTarget,
  testComponentNameCondition,
];
