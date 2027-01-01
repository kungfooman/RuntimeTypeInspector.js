import {expandType   } from '../src-transpiler/expandType.js';
import {deepEqualType} from './deepEqualType.js';
import {recordShape  } from './recordShape.js';
import './validateType.js';
/**
 * @param {string} source - An object type.
 * @returns {*} The type, with an empty list of properties when it names none.
 */
function objectType(source) {
  const type = expandType(source);
  return {
    ...type,
    properties: type.properties ?? {},
  };
}
/**
 * @param {string} record - The record type.
 * @param {string|undefined} expected - The object type it stands for.
 * @returns {boolean} Whether both are the same type.
 */
function becomes(record, expected) {
  const shape = recordShape(expandType(record));
  return deepEqualType(shape, expected && objectType(expected));
}
// Fixed keys are properties, and a quoted number remains text for `keyof`.
function testFixedKeys() {
  const names = becomes("Record<'a' | 'b', number>", '{a: number, b: number}');
  const kinds = becomes("Record<0 | '1', number>", "{0: number, '1': number}");
  return names && kinds;
}
// Fixed keys stay required next to a whole kind, unless they belong to it.
function testMixedKeys() {
  const mixed = becomes("Record<'a' | number, 1>", '{a: 1, [key: number]: 1}');
  const absorbed = becomes("Record<'a' | string, 1>", '{[key: string]: 1}');
  return mixed && absorbed;
}
// A whole kind of keys requires nothing, and unknown keys give no type at all.
function testOpenKeys() {
  return becomes('Record<string, 1>', '{[key: string]: 1}') && becomes('Record<RecordShapeNowhere, 1>', undefined);
}
// Without any key the record is an object that requires nothing.
function testNoKeys() {
  const shape = recordShape(expandType('Record<never, 1>'));
  return shape?.type === 'object' && Object.keys(shape.properties).length === 0;
}
export const tests = [
  testNoKeys,
  testFixedKeys,
  testMixedKeys,
  testOpenKeys,
];
