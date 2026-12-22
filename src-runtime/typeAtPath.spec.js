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
// No claim about a position means no type, inherited names included.
function testUnknownPositions() {
  const any = follow('any', ['a']);
  const missing = follow('{a: number}', ['constructor']);
  const beyond = follow('[number]', [3]);
  return any === undefined && missing === undefined && beyond === undefined;
}
export const tests = [
  testNestedPath,
  testTuplePositions,
  testUnionMembers,
  testOpenEndedShapes,
  testNamedTypes,
  testUnknownPositions,
];
