// Defaults inside a destructured parameter are checked when they apply. The
// passed argument does not contain them, so they need a check of their own.
/**
 * @typedef {object} Bag
 * @property {number} a - The amount.
 */
/**
 * @param {{ a: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
function fittingDefaults({a: x = 1} = {a: 2}) {
  return x;
}
/**
 * @param {{ a: number; }} param0 - The param0.
 * @returns {number} The result.
 */
function wrongDefault(
  // @ts-expect-error
  {a: x} = {a: 'wrongDefault'},
) {
  return x;
}
/**
 * @param {{ a: number; b: string; }} param0 - The param0.
 * @returns {number} The result.
 */
function unnamedProperty(
  // @ts-expect-error
  {a: x} = {a: 1, b: 2},
) {
  return x;
}
/**
 * @param {{ a?: number; }} param0 - The param0.
 * @returns {number} The result.
 */
function wrongInnerDefault(
  // @ts-expect-error
  {a: x = 'wrongInnerDefault'},
) {
  return x;
}
/**
 * @param {{ bag?: Bag; }} param0 - The param0.
 * @returns {number} The result.
 */
function nestedTypedef(
  // @ts-expect-error
  {bag: {a: x} = {a: 'nestedTypedef'}} = {},
) {
  return x;
}
/**
 * @param {{ bag?: Bag; }} param0 - The param0.
 * @returns {number} The result.
 */
function excessInnerDefault(
  // @ts-expect-error
  {bag: {a: x} = {a: 1, b: 2}} = {},
) {
  return x;
}
/**
 * @param {[number, ...string[]]} param0 - The param0.
 * @returns {string} The result.
 */
const tupleArrow = (
  // @ts-expect-error
  [x, y = 5] = [1],
) => y + x;
/**
 * @param {{ mode?: 'fast' | 'slow'; }} param0 - The param0.
 * @returns {string} The result.
 */
const literalArrow = (
  // @ts-expect-error
  {mode = 'fats'} = {},
) => mode;
fittingDefaults(); // ok
fittingDefaults({a: 3}); // ok
wrongDefault({a: 1}); // ok, the wrong default does not apply
wrongInnerDefault({a: 1}); // ok, the wrong default does not apply
wrongDefault(); // reports the default
unnamedProperty(); // reports the default
wrongInnerDefault({}); // reports the default
nestedTypedef(); // reports the default
excessInnerDefault(); // reports the default
tupleArrow(); // reports the default
literalArrow(); // reports the default
/** @param {Required<{size?: {width?: number}}>} options - The options. */
function requiredWrapper({
  // @ts-expect-error
  size: {width = 'requiredWrapper'},
}) {
  return width;
}
requiredWrapper({
  size: {},
}); // warns: the default behind the utility type applies
requiredWrapper({
  size: {
    width: 1,
  },
}); // ok
/** Defaults in methods, one level deeper than functions. */
class Panel {
  /**
   * @param {{size?: {width?: number}}} options - The options.
   * @returns {number} The width.
   */
  resize({
    // @ts-expect-error
    size: {width = 'resize'} = {},
  }) {
    return width;
  }
}
const panel = new Panel();
panel.resize({}); // warns: the default applies
panel.resize({
  size: {
    width: 1,
  },
}); // ok
