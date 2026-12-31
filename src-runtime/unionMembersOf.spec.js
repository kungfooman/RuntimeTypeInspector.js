import {expandType} from '../src-transpiler/expandType.js';
import {registerTypedef, typedefs} from './registerTypedef.js';
import {unionMembersOf} from './unionMembersOf.js';
import {validateType  } from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// Names lead to the union, and other types have no members.
function testNames() {
  registerTypedef('UnionInner', expandType('1 | 2'));
  registerTypedef('UnionOuter', 'UnionInner');
  const members = unionMembersOf('UnionOuter');
  delete typedefs.UnionInner;
  delete typedefs.UnionOuter;
  return members?.length === 2 && unionMembersOf('number') === undefined;
}
// `tsc` accepts the keys of either union member next to the optional key.
function testUnionInIntersection() {
  const type = '({h: number} | {p: number}) & {d?: string}';
  const h = 1;
  const p = 1;
  const d = 1;
  return fits({h}, type) && fits({p}, type) && !fits({h, d}, type) && !fits({d}, type);
}
// Arrays, functions and strings have properties of their own, and a missing
// optional property is no mistake.
function testOtherValues() {
  const a = 'x';
  const wrong = Object.assign([1], {a});
  return (
    fits([1], 'number[] & {a?: number}') &&
    !fits(wrong, 'number[] & {a?: number}') &&
    !fits([1], 'number[] & {a: number}') &&
    fits('a', 'string & {length: number}') &&
    fits(() => 1, '(() => number) & {a?: number}') &&
    !fits('a', 'string & {brand: true}')
  );
}
// An object that shares nothing with only optional properties stays wrong.
function testWeakTypes() {
  const h = 1;
  return !fits({h}, '{d?: string} & {e?: string}') && !fits({h}, '{d?: string}');
}
export const tests = [
  testNames,
  testUnionInIntersection,
  testOtherValues,
  testWeakTypes,
];
