/**
 * Keys written as numbers are numbers to `keyof` and quoted keys are text,
 * although both name the same property on a value.
 * @typedef {{0: string, '1': string, a: string}} Mixed
 * @typedef {{0: string, 'it\'s': string}} Escaped
 */
/** @param {keyof Mixed} key - Any key of the type. */
function plainKey(key) {
  return key;
}
plainKey(0); // ok
plainKey('1'); // ok
plainKey('a'); // ok
// @ts-expect-error
plainKey('0');
// @ts-expect-error
plainKey(1);
/** @param {keyof Partial<Readonly<Mixed>>} key - Keys survive utility types. */
function utilityKey(key) {
  return key;
}
utilityKey(0); // ok
// @ts-expect-error
utilityKey('0');
/** @param {keyof Required<Omit<Mixed, 'a'>>} key - Only the numeric names. */
function omittedKey(key) {
  return key;
}
omittedKey('1'); // ok
// @ts-expect-error
omittedKey('a');
// @ts-expect-error
omittedKey(1);
/** @param {keyof Readonly<Mixed | Escaped>} key - Only the shared key. */
function sharedKey(key) {
  return key;
}
sharedKey(0); // ok
// @ts-expect-error
sharedKey('a');
/** @param {Pick<Escaped, 'it\'s'>} value - Escapes mean the same everywhere. */
function escapedKey(value) {
  return value;
}
escapedKey({"it's": 'text'}); // ok
// @ts-expect-error
escapedKey({"it's": 1});
/** @param {Record<0 | 1, string>} value - Numeric literals as record keys. */
function recordKeys(value) {
  return value;
}
recordKeys({
  0: 'a',
  1: 'b',
}); // ok
recordKeys({
  0: 'a',
  // @ts-expect-error
  1: 2,
});
/** @param {Mixed[0]} value - The type of one numeric property. */
function indexedValue(value) {
  return value;
}
indexedValue('text'); // ok
// @ts-expect-error
indexedValue(5);
export {plainKey, utilityKey, omittedKey, sharedKey, escapedKey, recordKeys, indexedValue};
