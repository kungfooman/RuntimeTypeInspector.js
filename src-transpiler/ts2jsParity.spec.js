import {parse            } from '@babel/parser';
import {ts2js            } from './ts2js.js';
import {parserOptions    } from './parserOptions.js';
import {expandType       } from './expandType.js';
import {expandTypeBabelTS} from './expandTypeBabelTS.js';
import {expandTypeDepFree} from './expandTypeDepFree.js';
import {deepEqualType    } from '../src-runtime/deepEqualType.js';
import {parseJSDocTypedef} from './jsdoc-parsing-depfree/parseJSDocTypedef.js';
const warn = () => undefined;
/**
 * Expands one type string through the ts2js file path: wrapped as an
 * alias declaration, converted to JSDoc, then read back with the same
 * typedef parser the harvesters use. Returns the harvested shape.
 * @param {string} type - The type string to round-trip.
 * @returns {unknown} The harvested shape or undefined.
 */
function roundTripViaTs2js(type) {
  const converted = ts2js('type Tmp = ' + type + ';');
  const ast = parse(converted, parserOptions);
  const all = {};
  const templates = {};
  const constraints = {};
  for (const comment of ast.comments ?? []) {
    parseJSDocTypedef(all, templates, warn, comment, expandType, constraints);
  }
  return all.Tmp;
}
/**
 * Reads one declaration source through the ts2js file path into all three
 * records, the same way the harvesters do.
 * @param {string} src - The declaration source.
 * @returns {{all: Record<string, unknown>, templates: Record<string, string[]>, constraints: Record<string, unknown[]>}} The records.
 */
function harvestOne(src) {
  const converted = ts2js(src);
  const ast = parse(converted, parserOptions);
  const all = {};
  const templates = {};
  const constraints = {};
  for (const comment of ast.comments ?? []) {
    parseJSDocTypedef(all, templates, warn, comment, expandType, constraints);
  }
  return {
    all,
    templates,
    constraints,
  };
}
/**
 * Checks one type string four ways: direct through each of the three
 * expanders plus the ts2js round-trip. All four must agree canonically.
 * @param {string} type - The type string to check.
 * @returns {boolean} True when all four agree.
 */
function assertTs2jsParity(type) {
  const direct = expandType(type);
  const viaTs2js = roundTripViaTs2js(type);
  const fromBabel = expandTypeBabelTS(type);
  const fromDepFree = expandTypeDepFree(type);
  if (!deepEqualType(viaTs2js, direct) || !deepEqualType(fromBabel, direct) || !deepEqualType(fromDepFree, direct)) {
    console.warn(`ts2js parity mismatch for '${type}'`, {
      viaTs2js,
      direct,
      fromBabel,
      fromDepFree,
    });
    return false;
  }
  return true;
}
// Primitives survive the JSDoc spelling unchanged on every parser.
function testTs2jsPrimitiveParity() {
  const prims = ['string', 'number', 'boolean', 'any', 'unknown', 'never', 'void', 'null', 'undefined', 'bigint', 'symbol'];
  for (const type of prims) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Union and intersection spellings come back with the same members.
function testTs2jsUnionIntersectionParity() {
  const combos = ['string|number', 'string&number'];
  for (const type of combos) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Literals stay literals (numbers stay numbers, strings stay quoted) through the alias wrap.
function testTs2jsLiteralParity() {
  const literals = ['123', '"a"', 'true', 'false', '123n'];
  for (const type of literals) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Array spellings and generic references keep their element shapes, including nesting and bare parameters.
function testTs2jsArrayGenericsParity() {
  const generics = ['number[]', 'Array<number>', 'Array<string|number>', 'ArrayLike<number>', 'ReadonlyArray<number>', 'MyBox<T>', 'ArrayLike<ArrayLike<number>>'];
  for (const type of generics) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Plain tuples, rest spreads, optional tails, and literal tuples round-trip element for element.
function testTs2jsTupleParity() {
  const tuples = ['[string, number]', '[...number[]]', '[string, number?]', '[1, 2, 3]'];
  for (const type of tuples) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Flat object literals keep every property, including optional members.
function testTs2jsObjectParity() {
  const objects = ['{a: string}', '{a: string, b?: number}'];
  for (const type of objects) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Keyof, conditions, indexed access, and intersections over parameters are type-level forms ts2js must spell losslessly.
function testTs2jsKeyofConditionIndexedParity() {
  const nested = ['keyof T', 'keyof typeof obj', 'K extends string ? K : never', 'T[K]', 'T["a"]', 'K & string'];
  for (const type of nested) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Function and constructor signatures keep their tagged parameters and return types.
function testTs2jsFunctionNewParity() {
  const signatures = ['(a: number) => string', '() => void', 'new (a: number) => any'];
  for (const type of signatures) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Built-in containers keep their structured forms instead of degrading to references.
function testTs2jsBuiltinsParity() {
  const builtins = ['Map<string, any>', 'Set<number>', 'Promise<number>', 'Record<string, number>', 'Object', '{}'];
  for (const type of builtins) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Erased modifiers (readonly, unique) read the same on every leg of the round-trip.
function testTs2jsReadonlyUniqueParity() {
  const erased = ['readonly number[]', 'readonly [1, 2]', 'unique symbol'];
  for (const type of erased) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Type queries read the same path on every leg.
function testTs2jsTypeofParity() {
  const queries = ['typeof some.name', 'typeof Number'];
  for (const type of queries) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// A plain alias converts to one typedef with the union members intact and no template records.
function testTs2jsAliasDeclarationParity() {
  const {all, templates, constraints} = harvestOne('type Magic = string | number;');
  const want = expandType('string|number');
  if (!deepEqualType(all.Magic, want)) {
    console.warn('alias typedef mismatch', {
      actual: all.Magic,
      want,
    });
    return false;
  }
  if (templates.Magic !== undefined || constraints.Magic !== undefined) {
    console.warn('alias carries unexpected template records', {
      templates: templates.Magic,
      constraints: constraints.Magic,
    });
    return false;
  }
  return true;
}
// A constrained interface records the parameter name and the expanded bound side by side.
function testTs2jsConstrainedTemplateParity() {
  const {all, templates, constraints} = harvestOne('interface Box<T extends Element> { v: T }');
  const wantBound = expandType('Element');
  if (templates.Box === undefined || templates.Box.join(',') !== 'T') {
    console.warn('template name mismatch', {
      actual: templates.Box,
    });
    return false;
  }
  if (!deepEqualType(constraints.Box[0], wantBound)) {
    console.warn('constraint bound mismatch', {
      actual: constraints.Box[0],
      want: wantBound,
    });
    return false;
  }
  const wantShape = expandType('{v: T}');
  if (!deepEqualType(all.Box, wantShape)) {
    console.warn('constrained shape mismatch', {
      actual: all.Box,
      want: wantShape,
    });
    return false;
  }
  return true;
}
// Single heritage renders as an intersection of the parent with the inline own-members.
function testTs2jsHeritageSingleParity() {
  const {all} = harvestOne('interface Child extends Base { own: number }');
  const want = expandType('Base & {own: number}');
  if (!deepEqualType(all.Child, want)) {
    console.warn('heritage shape mismatch', {
      actual: all.Child,
      want,
    });
    return false;
  }
  return true;
}
// Multiple parents join left to right ahead of the own-members object.
function testTs2jsHeritageMultiParity() {
  const {all} = harvestOne('interface M extends Base1, Base2 { click: number }');
  const want = expandType('Base1 & Base2 & {click: number}');
  if (!deepEqualType(all.M, want)) {
    console.warn('multi heritage shape mismatch', {
      actual: all.M,
      want,
    });
    return false;
  }
  return true;
}
// A generic alias records its parameter, so references with arguments
// instantiate downstream instead of degrading to unregistered.
function testTs2jsGenericAliasParity() {
  const {all, templates} = harvestOne('type Box<T> = T[];');
  if (templates.Box === undefined || templates.Box.join(',') !== 'T') {
    console.warn('generic alias template mismatch', {
      actual: templates.Box,
    });
    return false;
  }
  const want = expandType('T[]');
  if (!deepEqualType(all.Box, want)) {
    console.warn('generic alias shape mismatch', {
      actual: all.Box,
      want,
    });
    return false;
  }
  return true;
}
// A constrained generic alias records the bound expanded alongside the name.
function testTs2jsConstrainedAliasParity() {
  const {all, templates, constraints} = harvestOne('type Dict<T extends Element> = Record<string, T>;');
  if (templates.Dict === undefined || templates.Dict.join(',') !== 'T') {
    console.warn('constrained alias template mismatch', {
      actual: templates.Dict,
    });
    return false;
  }
  const wantBound = expandType('Element');
  if (!deepEqualType(constraints.Dict[0], wantBound)) {
    console.warn('constrained alias bound mismatch', {
      actual: constraints.Dict[0],
      want: wantBound,
    });
    return false;
  }
  const want = expandType('Record<string, T>');
  if (!deepEqualType(all.Dict, want)) {
    console.warn('constrained alias shape mismatch', {
      actual: all.Dict,
      want,
    });
    return false;
  }
  return true;
}
// Named members keep their labels and optionality, including named rest,
// which the tuple reader keeps as a dotted member.
function testTs2jsNamedTupleParity() {
  const tuples = ['[a: string, b?: number]', '[first: string, ...rest: number[]]'];
  for (const type of tuples) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Index signatures keep the declared parameter name on every leg.
function testTs2jsIndexSignatureParity() {
  const signatures = ['{[n: number]: string}', '{[k: string]: number}'];
  for (const type of signatures) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Readonly on a property survives the alias wrap as a flag on the node.
function testTs2jsObjectReadonlyParity() {
  return assertTs2jsParity('{a?: string, readonly b: number}');
}
// Mapped modifiers and key remaps spell the same shape on every leg:
// element name, -?/+?/?, -readonly/+readonly/readonly, and as-remaps.
function testTs2jsMappedParity() {
  const mappings = [
    '{[K in TaskType]: 123}',
    '{[K in "a"|"b"]: number}',
    '{[K in TaskType]?: 123}',
    '{[K in TaskType]+?: 123}',
    '{[K in TaskType]-?: 123}',
    '{readonly [K in TaskType]: 123}',
    '{-readonly [K in TaskType]: 123}',
    '{+readonly [K in TaskType]: 123}',
    '{readonly [K in TaskType]+?: 123}',
    '{-readonly [K in TaskType]-?: 123}',
    '{[K in keyof T as K extends string ? K : never]: number}',
    '{[K in keyof T as Uppercase<K & string>]: number}',
    '{[K in keyof T]: number}',
  ];
  for (const type of mappings) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Rest parameters in function types keep their name and element type.
function testTs2jsRestParamParity() {
  const signatures = ['(a: number, ...rest: string[]) => void', 'new (...args: any[]) => any'];
  for (const type of signatures) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// Template literals spell the same quasis and holes on every leg.
function testTs2jsTemplateLiteralParity() {
  // eslint-disable-next-line no-template-curly-in-string
  const templates = ['`${A}_id`', '`id`'];
  for (const type of templates) {
    if (!assertTs2jsParity(type)) {
      return false;
    }
  }
  return true;
}
// JSDoc-only spellings are not TypeScript: ts2js consumes TS source, so
// the alias wrap rejects them at parse time instead of guessing.
function testTs2jsRejectsNonTsInput() {
  const inputs = ['number?', '?number', '*'];
  for (const type of inputs) {
    let threw = false;
    try {
      ts2js('type Tmp = ' + type + ';');
    } catch {
      threw = true;
    }
    if (threw === false) {
      console.warn(`ts2js accepts non-TS input '${type}'`);
      return false;
    }
  }
  return true;
}
// Readonly members survive on interfaces too, flat and through heritage,
// including combined with optionality.
function testTs2jsReadonlyInterfaceParity() {
  const cases = [
    ['interface Box { readonly b: number; }', 'Box', expandType('{readonly b: number}')],
    ['interface Box { readonly b?: string; }', 'Box', expandType('{readonly b?: string}')],
    ['interface Child extends Base { readonly own: number }', 'Child', expandType('Base & {readonly own: number}')],
  ];
  for (const [src, name, want] of cases) {
    const {all} = harvestOne(src);
    if (!deepEqualType(all[name], want)) {
      console.warn('readonly interface mismatch', {
        src,
        actual: all[name],
        want,
      });
      return false;
    }
  }
  return true;
}
export const tests = [
  testTs2jsPrimitiveParity,
  testTs2jsUnionIntersectionParity,
  testTs2jsLiteralParity,
  testTs2jsArrayGenericsParity,
  testTs2jsTupleParity,
  testTs2jsObjectParity,
  testTs2jsKeyofConditionIndexedParity,
  testTs2jsFunctionNewParity,
  testTs2jsBuiltinsParity,
  testTs2jsReadonlyUniqueParity,
  testTs2jsTypeofParity,
  testTs2jsNamedTupleParity,
  testTs2jsIndexSignatureParity,
  testTs2jsObjectReadonlyParity,
  testTs2jsMappedParity,
  testTs2jsRestParamParity,
  testTs2jsTemplateLiteralParity,
  testTs2jsRejectsNonTsInput,
  testTs2jsAliasDeclarationParity,
  testTs2jsConstrainedTemplateParity,
  testTs2jsHeritageSingleParity,
  testTs2jsHeritageMultiParity,
  testTs2jsReadonlyInterfaceParity,
  testTs2jsGenericAliasParity,
  testTs2jsConstrainedAliasParity,
];
