// The passed argument is checked as a whole, so the verdict never depends on
// what the pattern happens to name. An absent argument is always fine, the
// default stands in for it.
/**
 * @typedef {object} Bag
 * @property {number} a - The amount.
 */
/** @typedef {[number, number]} Pair */
/**
 * @param {{ bag: Bag; }} [param0] - The param0.
 * @returns {number} The result.
 */
function nestedTypedef({bag: {a: x}} = {bag: {a: 1}}) {
  return x;
}
/**
 * The documented type is not marked optional, the default makes it so.
 * @param {Bag} param0 - The param0.
 * @returns {number} The result.
 */
function requiredTypedef({a: x} = {a: 1}) {
  return x;
}
/**
 * @param {Pair} [param0] - The param0.
 * @returns {number} The result.
 */
function tupleTypedef([x, y] = [1, 2]) {
  return x + y;
}
/**
 * @param {{ 'a-b': number; "c": string; 0: boolean; }} [param0] - The param0.
 * @returns {number} The result.
 */
function literalKeys({'a-b': x, c, 0: y} = {'a-b': 1, c: 'one', 0: true}) {
  return y ? x : c.length;
}
/**
 * @param {{ a: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
function computedLiteral({['a']: x} = {a: 1}) {
  return x;
}
/**
 * @param {[first: number, second?: string]} [param0] - The param0.
 * @returns {string} The result.
 */
function labelledTuple([x, y = 'none'] = [1]) {
  return y + x;
}
/**
 * @param {[number, ...string[]]} [param0] - The param0.
 * @returns {number} The result.
 */
function tupleRest([x, ...others] = [1]) {
  return x + others.length;
}
/**
 * @param {{ a: number; b: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
function objectRest({a: x, ...others} = {a: 1, b: 2}) {
  return x + others.b;
}
/**
 * @param {{ bag: Bag; }} [param0] - The param0.
 * @returns {number} The result.
 */
const nestedArrow = ({bag: {a: x}} = {bag: {a: 1}}) => x;
/**
 * @param {{ a: number; b: string; }} [param0] - The param0.
 * @returns {number} The result.
 */
function unnamedProperty({a: x} = {a: 1, b: 'one'}) {
  return x;
}
/**
 * @param {{ a: number; }} param0 - The param0.
 * @returns {number} The result.
 */
function emptyPattern({} = {a: 1}) {
  return 1;
}
/**
 * An array type promises no length, so missing elements are fine.
 * @param {number[]} [param0] - The param0.
 * @returns {number} The result.
 */
function shortArray([x, y] = [1, 2]) {
  return x ?? y;
}
/**
 * @param {{ 'a\tb': number; 'it\'s': string; }} param0 - The param0.
 * @returns {string} The result.
 */
function escapedKeys({'a\tb': x, 'it\'s': y}) {
  return y + x;
}
nestedTypedef(); // ok
nestedTypedef({bag: {a: 10}}); // ok
requiredTypedef(); // ok
requiredTypedef(undefined); // ok
requiredTypedef({a: 10}); // ok
tupleTypedef(); // ok
tupleTypedef([3, 4]); // ok
literalKeys(); // ok
literalKeys({'a-b': 10, c: 'two', 0: false}); // ok
computedLiteral(); // ok
computedLiteral({a: 10}); // ok
labelledTuple(); // ok
labelledTuple([10]); // ok
labelledTuple([10, 'two']); // ok
tupleRest(); // ok
tupleRest([10, 'two', 'three']); // ok
objectRest(); // ok
objectRest({a: 10, b: 20}); // ok
nestedArrow(); // ok
nestedArrow({bag: {a: 10}}); // ok
unnamedProperty({a: 10, b: 'two'}); // ok
emptyPattern({a: 10}); // ok
shortArray([]); // ok
shortArray([10]); // ok
escapedKeys({'a\tb': 10, "it's": 'two'}); // ok
// @ts-expect-error
nestedTypedef({bag: {a: 'nestedTypedef'}});
// @ts-expect-error
requiredTypedef({a: 'requiredTypedef'});
// @ts-expect-error
tupleTypedef([3, 'tupleTypedef']);
// @ts-expect-error
literalKeys({'a-b': 'literalKeys', c: 'two', 0: false});
// @ts-expect-error
literalKeys({'a-b': 10, c: 'two', 0: 'literalKeys'});
// @ts-expect-error
computedLiteral({a: 'computedLiteral'});
// @ts-expect-error
labelledTuple([10, 20]);
// @ts-expect-error
tupleRest([10, 'two', 3]);
// @ts-expect-error
objectRest({a: 10, b: 'objectRest'});
// @ts-expect-error
nestedArrow({bag: {a: 'nestedArrow'}});
// @ts-expect-error
unnamedProperty({a: 10, b: 20});
// @ts-expect-error
unnamedProperty({a: 10});
// @ts-expect-error
unnamedProperty({a: 10, b: 'two', c: 'excess'});
// @ts-expect-error
emptyPattern({a: 'emptyPattern'});
// @ts-expect-error
shortArray([10, 20, 'shortArray']);
// @ts-expect-error
escapedKeys({'a\tb': 'escapedKeys', "it's": 'two'});
