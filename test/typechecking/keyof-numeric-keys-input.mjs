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
/**
 * @typedef {{pair: Mixed | Escaped, one: {0: string, b: string}, open?: Mixed | null}} Holder
 */
/**
 * @template Left - The first alternative.
 * @template Right - The second alternative.
 * @typedef {Left | Right} Either
 */
/** @param {keyof Holder['pair']} key - A union behind a property. */
function propertyKey(key) {
  return key;
}
propertyKey(0); // ok
// @ts-expect-error
propertyKey('a');
/** @param {keyof Partial<Holder['pair' | 'one']>} key - Several properties. */
function propertiesKey(key) {
  return key;
}
propertiesKey(0); // ok
// @ts-expect-error
propertiesKey('b');
/** @param {keyof NonNullable<Holder['open']>} key - A nullable property. */
function presentKey(key) {
  return key;
}
presentKey('1'); // ok
// @ts-expect-error
presentKey(1);
/** @param {keyof Either<Mixed, {a: number}>} key - A generic union. */
function eitherKey(key) {
  return key;
}
eitherKey('a'); // ok
// @ts-expect-error
eitherKey(0);
/** @param {keyof [string, number]} key - Positions and members of a list. */
function listKey(key) {
  return key;
}
listKey(0); // ok
listKey('1'); // ok
listKey('length'); // ok
// @ts-expect-error
listKey('2');
/** @param {keyof Record<string, number>} key - Any text. */
function recordKey(key) {
  return key;
}
recordKey('anything'); // ok
// @ts-expect-error
recordKey(0);
/** @param {keyof ({[index: number]: string} | {0: string, a: string})} key - Shared. */
function openKey(key) {
  return key;
}
openKey(0); // ok
// @ts-expect-error
openKey('a');
/** Fields keep the kind they are written in. */
class Slots {
  0 = 'number';
  '1' = 'text';
}
/** @param {keyof Slots} key - A field. */
function slotKey(key) {
  return key;
}
slotKey(0); // ok
slotKey('1'); // ok
// @ts-expect-error
slotKey('0');
// @ts-expect-error
slotKey(1);
/** A subclass has the fields and methods of its base as well. */
class NamedSlots extends Slots {
  title = 'slots';
}
/** @param {keyof NamedSlots} key - A field of either class. */
function namedSlotKey(key) {
  return key;
}
namedSlotKey('title'); // ok
namedSlotKey(0); // ok
namedSlotKey('1'); // ok
// @ts-expect-error
namedSlotKey('missing');
export {
  NamedSlots,
  namedSlotKey,
  Slots,
  slotKey,
  listKey,
  recordKey,
  openKey,
  plainKey,
  utilityKey,
  omittedKey,
  sharedKey,
  escapedKey,
  recordKeys,
  indexedValue,
  propertyKey,
  propertiesKey,
  presentKey,
  eitherKey,
};
