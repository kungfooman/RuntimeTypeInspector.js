/**
 * Whether a resolved key can name a property: text or a number, but not a
 * type node like the condition a mapped key can still be.
 * @example
 * isKeyName('a'); // true
 * isKeyName(0); // true
 * isKeyName({type: 'condition'}); // false
 * @param {*} key - The resolved key.
 * @returns {boolean} True for text and numbers.
 */
function isKeyName(key) {
  return typeof key === 'string' || typeof key === 'number';
}
export {isKeyName};
