/**
 * Name to look up among the keys of an object type for a value typed as one
 * of its keys. Keys are stored as text, but a numeric key is a number to
 * `keyof`: `keyof {0: string}` admits `0` and not `'0'`.
 * @example
 * keyofName('a'); // 'a'
 * keyofName(0); // '0'
 * @example
 * keyofName('0'); // undefined
 * @param {*} value - The value to check.
 * @returns {string|undefined} The name, undefined when no key can match.
 */
function keyofName(value) {
  if (typeof value === 'number') {
    return String(value);
  }
  const isNumeric = typeof value === 'string' && String(Number(value)) === value;
  if (typeof value !== 'string' || isNumeric && value !== 'NaN' && value !== 'Infinity') {
    return undefined;
  }
  return value;
}
export {keyofName};
