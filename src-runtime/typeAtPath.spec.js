import {deepEqualType  } from './deepEqualType.js';
import {expandType     } from '../src-transpiler/expandType.js';
import {registerTypedef} from './registerTypedef.js';
import {typeAtPath     } from './typeAtPath.js';
/**
 * @param {string} source - Type source to follow the path into.
 * @param {(string|number)[]} path - Names and positions to follow.
 * @returns {*} The type found.
 */
function follow(source, path) {
  const type = expandType(source);
  return typeAtPath(type, path);
}
// Names lead into objects and positions into arrays, in any nesting.
function testNestedPath() {
  const found = follow('{a: {b: number}[]}', ['a', 0, 'b']);
  return found === 'number';
}
// Labelled, optional and rest elements all name their own type, and a rest
// element answers for every position from its own onwards.
function testTuplePositions() {
  const second = follow('[first: number, second?: string]', [1]);
  const unnamedRest = follow('[number, ...string[]]', [5]);
  const namedRest = follow('[number, ...more: string[]]', [1]);
  return second === 'string' && unnamedRest === 'string' && namedRest === 'string';
}
// Each union member may type the position differently, so all of them count,
// while members without the position, like undefined, have no say.
function testUnionMembers() {
  const both = follow('{a: number} | {a: string}', ['a']);
  const one = follow('{a: number} | undefined', ['a']);
  const expected = expandType('number | string');
  return deepEqualType(both, expected) && one === 'number';
}
// Open-ended shapes type every name.
function testOpenEndedShapes() {
  const record = follow('Record<string, number>', ['a']);
  const signature = follow('{[name: string]: number}', ['a']);
  return record === 'number' && signature === 'number';
}
// A named type is only known here at runtime, also behind an optional marker.
function testNamedTypes() {
  registerTypedef('TypeAtPathBag', expandType('{a?: number}'));
  const found = follow('{bag?: TypeAtPathBag}', ['bag', 'a']);
  return found.atomType === 'number';
}
// Utilities change which properties exist or may be absent, not where they
// are, so every one of them must let the path through.
function testUtilityTypes() {
  const wrappers = [
    'Partial<{a: {b: number}}>',
    'Required<{a?: {b: number}}>',
    'Readonly<{a: {b: number}}>',
    "Pick<{a: {b: number}, c: string}, 'a'>",
    "Omit<{a: {b: number}, c: string}, 'c'>",
    'Required<{a?: Partial<{b: number}>}>',
  ];
  return wrappers.every((source) => {
    const found = follow(source, ['a', 'b']);
    return (found.atomType ?? found.type ?? found) === 'number';
  });
}
// No claim about a position means no type, inherited names included.
function testUnknownPositions() {
  const any = follow('any', ['a']);
  const missing = follow('{a: number}', ['constructor']);
  const beyond = follow('[number]', [3]);
  return any === undefined && missing === undefined && beyond === undefined;
}
// A type that only refers to itself must end without a type instead of
// overflowing the stack, whichever way it refers to itself.
function testCircularTypes() {
  registerTypedef('TypeAtPathLoop', expandType('Readonly<TypeAtPathLoop>'));
  registerTypedef('TypeAtPathUnion', expandType('TypeAtPathUnion | null'));
  const loop = follow('TypeAtPathLoop', ['a']);
  const union = follow('TypeAtPathUnion', ['a']);
  return loop === undefined && union === undefined;
}
// Names, conditions and indexed access stand for another type, which decides.
function testStandInTypes() {
  registerTypedef('TypeAtPathPair', expandType('[string, number]'));
  const named = follow('TypeAtPathPair', [1]);
  const indexed = follow("{pair: TypeAtPathPair}['pair']", [0]);
  return named === 'number' && indexed === 'string';
}
// Positions only exist in lists, and a position in front of a rest element
// has its own type.
function testPositionsOutsideLists() {
  const object = follow('{0: number}', [0]);
  const before = follow('[number, ...string[]]', [0]);
  return object === undefined && before === 'number';
}
// Partial lets a property be absent, so `undefined` is a valid default for it.
function testPartialMarksOptional() {
  const found = follow('Partial<{a: number}>', ['a']);
  return found.optional === true;
}
export const tests = [
  testPartialMarksOptional,
  testCircularTypes,
  testStandInTypes,
  testPositionsOutsideLists,
  testNestedPath,
  testTuplePositions,
  testUnionMembers,
  testOpenEndedShapes,
  testNamedTypes,
  testUtilityTypes,
  testUnknownPositions,
];
