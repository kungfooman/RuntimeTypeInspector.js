/**
 * Whether a property name is the text of a number, the way JavaScript itself
 * spells that number: `{1.50: x}` has the property `1.5`.
 * @example
 * isNumericName('0'); // true
 * isNumericName('a'); // false
 * @example
 * isNumericName('01'); // false
 * isNumericName('NaN'); // false
 * @param {string} name - The property name.
 * @returns {boolean} True for the canonical text of a finite number.
 */
function isNumericName(name) {
  const number = Number(name);
  return Number.isFinite(number) && String(number) === name;
}
export {isNumericName};
