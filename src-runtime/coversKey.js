/**
 * Whether a list of keys admits a key. Besides names and numbers a list can
 * hold a whole kind, written as an object with the `atomType` `string` or `number`.
 * @example
 * coversKey(['a', {atomType: 'number'}], 5); // true
 * coversKey(['a', {atomType: 'number'}], 'b'); // false
 * @example
 * // a whole kind is only covered by itself, never by single names
 * coversKey(['a'], {atomType: 'string'}); // false
 * @param {*[]} keys - The keys to search.
 * @param {*} key - A name, a number or a whole kind.
 * @returns {boolean} True when the key is one of them.
 */
function coversKey(keys, key) {
  const kind = key.atomType ?? typeof key;
  return keys.some((entry) => entry === key || entry.atomType === kind);
}
export {coversKey};
