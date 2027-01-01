/**
 * Types of the JavaScript library that exist only for `tsc`, so there is no
 * constructor to look up. A typedef or class of the same name comes first.
 * The object has no prototype, so `constructor` is not found by accident.
 * @type {Record<string, (value: any) => boolean>}
 * @example
 * libraryTypes.PropertyKey(Symbol.iterator); // true
 */
const libraryTypes = Object.assign(Object.create(null), {
  PromiseLike: (value) => typeof value?.then === 'function',
  PropertyKey: (value) => ['string', 'number', 'symbol'].includes(typeof value),
  RegExpExecArray: (value) => Array.isArray(value) && typeof value.index === 'number',
  // `index` and `input` are optional here, because `/x/g` leaves them out.
  RegExpMatchArray: (value) => Array.isArray(value),
  TemplateStringsArray: (value) => Array.isArray(value?.raw),
  ThisType: (value) => value !== null && value !== undefined,
  WeakKey: (value) => value !== null && ['object', 'function', 'symbol'].includes(typeof value),
});
export {libraryTypes};
