import {expandType   } from '../src-transpiler/expandType.js';
import {mergeProperty} from './mergeProperty.js';
import {registerTypedef, typedefs} from './registerTypedef.js';
import {resolveObjectSide} from './resolveObjectSide.js';
import {validateType     } from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// The same type twice stays as it is, so its flags survive.
function testSameType() {
  return mergeProperty('union', 'number', 'number') === 'number';
}
// `tsc` gives `(A | B)["kind"]` the types of both members.
function testUnionProperty() {
  const type = '({kind: 1} | {kind: 2} | {kind: 3})["kind"]';
  return fits(1, type) && fits(2, type) && fits(3, type) && !fits(4, type);
}
// In an intersection the order of the members makes no difference.
function testIntersectionProperty() {
  const first = '({kind: 3} & {kind: number})["kind"]';
  const last = '({kind: number} & {kind: 3})["kind"]';
  return fits(3, first) && fits(3, last) && !fits(4, first) && !fits(4, last);
}
// A property that one member of the union leaves out may be missing.
function testOptionalProperty() {
  const union = resolveObjectSide(expandType('{a?: 1} | {a: 2}'), silent);
  const both = resolveObjectSide(expandType('{a?: number} & {a: 2}'), silent);
  return union?.properties.a.optional === true && both?.properties.a.optional === false;
}
// The merged shape is reused until a type is registered again.
function testCache() {
  const type = expandType('MergedKind & {other: 1}');
  registerTypedef('MergedKind', expandType('{kind: 1}'));
  const first = resolveObjectSide(type, silent);
  const isReused = resolveObjectSide(type, silent) === first;
  registerTypedef('MergedKind', expandType('{kind: 2}'));
  const isRenewed = resolveObjectSide(type, silent)?.properties.kind === 2;
  delete typedefs.MergedKind;
  return isReused && isRenewed;
}
// The order of the members makes no difference for a missing property either.
function testOptionalOrder() {
  const optionalOf = (type) => resolveObjectSide(expandType(type), silent)?.properties.a.optional;
  return (
    optionalOf('{a: 1} | {a?: 2}') === true &&
    optionalOf('{a: 1} | {a: 2}') === false &&
    optionalOf('{a: 2} & {a?: number}') === false &&
    optionalOf('{a?: 2} & {a?: number}') === true
  );
}
export const tests = [
  testOptionalOrder,
  testCache,
  testSameType,
  testUnionProperty,
  testIntersectionProperty,
  testOptionalProperty,
];
