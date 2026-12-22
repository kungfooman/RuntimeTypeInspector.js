import {unescapeString} from './unescapeString.js';
/**
 * Name of an object type member as the runtime sees it on a value: quotes
 * are only spelling, and numeric keys turn into their canonical string.
 * @example
 * propertyKeyName("'a-b'"); // 'a-b'
 * propertyKeyName('a'); // 'a'
 * @example
 * propertyKeyName(0); // '0'
 * propertyKeyName('1.50'); // '1.5'
 * @param {*} key - The key as parsed: source text or a number.
 * @returns {string|undefined} The name, undefined when it is not static.
 */
function propertyKeyName(key) {
  if (typeof key === 'number') {
    return String(key);
  }
  if (typeof key !== 'string') {
    return undefined;
  }
  if (/^(['"]).*\1$/s.test(key)) {
    return unescapeString(key.slice(1, -1));
  }
  if (/^\.?\d/.test(key)) {
    return String(Number(key));
  }
  return key;
}
export {propertyKeyName};
