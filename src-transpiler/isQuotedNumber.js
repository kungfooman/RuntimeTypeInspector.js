import {propertyKeyName} from './propertyKeyName.js';
/**
 * Whether a key in type source is a quoted number. Its name alone cannot be
 * told from a plain number later, while `keyof` keeps the two apart.
 * @example
 * isQuotedNumber("'0'"); // true
 * isQuotedNumber('0'); // false
 * isQuotedNumber("'a'"); // false
 * @param {*} key - The key as parsed: source text or a number.
 * @returns {boolean} True when the quotes carry meaning.
 */
function isQuotedNumber(key) {
  if (typeof key !== 'string' || !/^['"]/.test(key)) {
    return false;
  }
  const name = propertyKeyName(key);
  const number = Number(name);
  return Number.isFinite(number) && String(number) === name;
}
export {isQuotedNumber};
