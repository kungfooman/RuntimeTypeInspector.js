// Arrow functions have no `arguments` object, so checks that need the passed
// value read it from a wrapper that stores the arguments first.
/**
 * @typedef {object} Bag
 * @property {number} a - The amount.
 */
/**
 * @param {{ a: number; }} param0 - The param0.
 * @returns {number} The result.
 */
const renamedArrow = ({a: x}) => x + x;
/**
 * @param {Bag} [param0] - The param0.
 * @returns {number} The result.
 */
const typedefArrow = ({a: x} = {a: 1}) => {
  return x;
};
/**
 * @param {number[]} param0 - The param0.
 * @param {string} label - The label.
 * @returns {string} The result.
 */
const arrayArrow = ([x], label) => label + x;
/**
 * @param {Bag} param0 - The param0.
 * @returns {Promise<number>} The result.
 */
const asyncArrow = async ({a}) => {
  await null;
  return a;
};
/**
 * The inner arrow must not read the arguments of the function around it.
 * @param {string} text - An argument the inner arrow would mistake for its own.
 * @returns {(bag: Bag) => string} The inner arrow.
 */
function outer(text) {
  /**
   * @param {Bag} param0 - The param0.
   * @returns {string} The result.
   */
  const inner = ({a}) => text + a;
  return inner;
}
class Holder {
  scale = 2;
  /**
   * @param {Bag} param0 - The param0.
   * @returns {number} The result.
   */
  scaled = ({a}) => a * this.scale;
}
renamedArrow({a: 10}); // ok
typedefArrow(); // ok
typedefArrow({a: 10}); // ok
arrayArrow([1], 'one'); // ok
asyncArrow({a: 10}); // ok
outer('text')({a: 10}); // ok
new Holder().scaled({a: 10}); // ok
// @ts-expect-error
renamedArrow({a: 'renamedArrow'});
// @ts-expect-error
typedefArrow({a: 'typedefArrow'});
// @ts-expect-error
arrayArrow(['arrayArrow'], 'one');
// @ts-expect-error
asyncArrow({a: 'asyncArrow'});
// @ts-expect-error
outer('text')({a: 'inner'});
// @ts-expect-error
new Holder().scaled({a: 'scaled'});
