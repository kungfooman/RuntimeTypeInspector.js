import {expandType       } from '../src-transpiler/expandType.js';
import {collectCandidates} from './collectCandidates.js';
import {readProperty, unreadable} from './readProperty.js';
import {validateType} from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} a - The property that can be read.
 * @returns {object} An object whose second property throws.
 */
const withThrowingGetter = (a) => ({
  a,
  get b() {
    throw Error('Not supported');
  },
});
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// Only a throwing getter is unreadable, a missing property is `undefined`.
function testRead() {
  const value = withThrowingGetter(1);
  return (
    readProperty(value, 'a') === 1 &&
    readProperty(value, 'c') === undefined &&
    readProperty(value, 'b') === unreadable
  );
}
// The program must not crash because of a check, and a property that can not
// be read is no mistake. All other properties still count.
function testValidate() {
  const good = withThrowingGetter(1);
  const bad = withThrowingGetter('x');
  const types = [
    '{a: number, b: number}',
    '{a: number} & {b: number}',
    '{a: number, [key: string]: number}',
    '{[key: string]: number}',
    'string | {a: number, b: number}',
  ];
  return types.every((type) => fits(good, type) && !fits(bad, type));
}
// Template arguments are collected from the same values.
function testCollect() {
  const type = expandType('{a: T, b: T}');
  const candidates = collectCandidates(withThrowingGetter(1), type);
  return candidates.length === 1 && candidates[0].value === 1;
}
// Arrays with extra properties take another path through intersections.
function testArrayInIntersection() {
  const value = Object.defineProperty([1], 'b', {
    get() {
      throw Error('Not supported');
    },
  });
  return fits(value, 'number[] & {b: number}');
}
export const tests = [
  testRead,
  testValidate,
  testCollect,
  testArrayInIntersection,
];
