import {runChecks    } from './runChecks.js';
import {parse        } from '@babel/parser';
import {parserOptions} from './parserOptions.js';
import {Asserter     } from './Asserter.js';
import {expandType   } from './expandType.js';
/**
 * @param {string} src - Source code with one class to convert.
 * @returns {{out: string, warnings: any[]}} Converted code and warnings.
 */
function shapeFor(src) {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args);
  const asserter = new Asserter({
    expandType,
    addHeader: false,
    filename: 'test.js',
  });
  const out = asserter.getHeader() + asserter.toSource(parse(src, parserOptions));
  console.warn = origWarn;
  return {out, warnings};
}
// Field initializers infer number, string and boolean.
function testFieldInference() {
  const {out, warnings} = shapeFor('class A { x = 1; s = "a"; b = true; }');
  if (!out.includes(`registerTypedef('A'`)) {
    return false;
  }
  if (!out.includes('"x": "number"') || !out.includes('"s": "string"') || !out.includes('"b": "boolean"')) {
    return false;
  }
  return warnings.length === 0;
}
// Field JSDoc wins over the inferred initializer type.
function testJSDocBeatsInference() {
  const {out, warnings} = shapeFor('class A { /** @type {string} */ x = 1; }');
  if (!out.includes('"x": "string"') || out.includes('"x": "number"')) {
    return false;
  }
  return warnings.length === 0;
}
// A bare field with no type info emits no typedef.
function testBareFieldSkipped() {
  const {out, warnings} = shapeFor('class A { x; }');
  if (out.includes('registerTypedef')) {
    return false;
  }
  return warnings.length === 0;
}
// Static and private members never enter the shape.
function testStaticAndPrivateSkipped() {
  const {out} = shapeFor('class A { static s = 1; x = 1; }');
  if (!out.includes('"x": "number"') || out.includes('"s"')) {
    return false;
  }
  return true;
}
// Constructor writes infer types, JSDoc wins.
function testConstructorAssign() {
  const {out, warnings} = shapeFor('class A { constructor() { this.n = 5; /** @type {string} */ this.t = "x"; } }');
  if (!out.includes('"n": "number"') || !out.includes('"t": "string"')) {
    return false;
  }
  return warnings.length === 0;
}
// The field declaration wins constructor conflicts silently.
function testFieldBeatsConstructor() {
  // Declaration site wins silently when only one side is JSDoc.
  const {out, warnings} = shapeFor('class A { /** @type {string} */ x = "a"; constructor() { this.x = 1; } }');
  if (!out.includes('"x": "string"')) {
    return false;
  }
  return warnings.length === 0;
}
// Two conflicting JSDocs warn and the field wins.
function testConflictingJSDocWarns() {
  // Two humans disagreeing: field wins, warning emitted.
  const {out, warnings} = shapeFor('class A { /** @type {string} */ x = "a"; constructor() { /** @type {number} */ this.x = 1; } }');
  if (!out.includes('"x": "string"')) {
    return false;
  }
  return warnings.some(args => args.join(' ').includes('conflicting JSDoc types'));
}
// Conditional writes become optional props.
function testConditionalIsOptional() {
  const {out} = shapeFor('class A { constructor(o) { if (o) this.c = true; } }');
  if (!out.includes('"c"') || !out.includes('"optional": true')) {
    return false;
  }
  return true;
}
// Inline Object.assign literals contribute their keys.
function testObjectAssignInline() {
  const {out} = shapeFor('class A { constructor() { Object.assign(this, { w: 1 }); } }');
  return out.includes('"w": "number"');
}
// Methods harvest as Function, getter-only as readonly.
function testMethodsAndAccessors() {
  const {out} = shapeFor('class A { m() {} get ro() { return 1; } get rw() { return 1; } set rw(v) {} }');
  if (!out.includes('"m": "Function"')) {
    return false;
  }
  if (!out.includes('"readonly": true')) {
    return false;
  }
  return true;
}
// An empty class emits no typedef.
function testEmptyClassSkipped() {
  const {out, warnings} = shapeFor('class A {}');
  if (out.includes('registerTypedef')) {
    return false;
  }
  return warnings.length === 0;
}
// Anonymous classes emit no typedef.
function testAnonymousSkipped() {
  const {out} = shapeFor('const A = class { x = 1; };');
  return !out.includes('registerTypedef');
}
// Hand-written typedefs win: harvest skips the second emission.
function testHandTypedefSkipsHarvest() {
  const src = `/** @typedef {{x: string}} A */\nclass A { x = 1; }`;
  const {out} = shapeFor(src);
  const count = out.split(`registerTypedef('A'`).length - 1;
  if (count !== 1) {
    return false;
  }
  // Hand-written shape (string) wins over harvested inference (number).
  if (!out.includes('"x": "string"') || out.includes('"x": "number"')) {
    return false;
  }
  return true;
}
// Numeric and quoted fields are properties like any other.
function testNumericField() {
  const {out} = shapeFor('class A { 0 = 1; "b-c" = 2; }');
  return out.includes('"0": "number"') && out.includes('"b-c": "number"');
}
// A quoted numeric field is text to `keyof` and a plain one a number, also in
// a subclass, and quotes around other names mean nothing.
function testNumericFieldKinds() {
  const src = `
    class NumericFields {
      '0' = 1;
      1 = 1;
      'a' = 1;
    }
    class MoreNumericFields extends NumericFields {
      '2' = 1;
    }
    /** @param {keyof MoreNumericFields} key - The key. */
    function pick(key) {
      return key;
    }
  `;
  return runChecks(src, 'pick', (scope, {hits}) => {
    const {pick} = scope;
    const before = hits.length;
    ['0', 1, 'a', '2'].forEach(pick);
    const afterValid = hits.length;
    [0, '1', 2].forEach(pick);
    return afterValid === before && hits.length === before + 3;
  });
}
// Quotes only matter around numbers, so the emitted shape of a class with
// other quoted names carries no note about them.
function testQuotedNamesNeedNoNote() {
  const src = `
    class QuotedNames {
      'data-id' = 1;
      '0' = 1;
    }
  `;
  const plain = shapeFor(src.replace("'0' = 1;", ''));
  const numeric = shapeFor(src);
  return !plain.out.includes('quotedKeys') && numeric.out.includes('quotedKeys');
}
const tests = [
  testQuotedNamesNeedNoNote,
  testNumericFieldKinds,
  testNumericField,
  testFieldInference,
  testJSDocBeatsInference,
  testBareFieldSkipped,
  testStaticAndPrivateSkipped,
  testConstructorAssign,
  testFieldBeatsConstructor,
  testConflictingJSDocWarns,
  testConditionalIsOptional,
  testObjectAssignInline,
  testMethodsAndAccessors,
  testEmptyClassSkipped,
  testAnonymousSkipped,
  testHandTypedefSkipsHarvest,
];
export {tests};
