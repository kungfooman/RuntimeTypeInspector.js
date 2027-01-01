const mutators = [
  'copyWithin',
  'fill',
  'pop',
  'push',
  'reverse',
  'shift',
  'sort',
  'splice',
  'unshift',
];
/**
 * Names among the keys of an array or a tuple: the members every array has
 * and, for a tuple, its positions as text.
 * @example
 * listKeys(expandType('number[]')).includes('length'); // true
 * listKeys(expandType('number[]')).includes('0'); // false
 * @example
 * listKeys(expandType('[string, number]')).includes('1'); // true
 * listKeys(expandType('[string, number]')).includes('2'); // false
 * @param {*} type - The array, tuple or `ReadonlyArray` type.
 * @returns {string[]} The names.
 */
function listKeys(type) {
  /** @type {*[]} */
  const elements = type.elements ?? [];
  const fixed = elements.filter((element) => element.type !== 'rest' && !element.dotDot);
  const positions = fixed.map((_, index) => String(index));
  const names = Object.getOwnPropertyNames(Array.prototype);
  const hidden = ['constructor', ...type.name === 'ReadonlyArray' ? mutators : []];
  const members = names.filter((name) => !hidden.includes(name));
  return [...positions, ...members];
}
export {listKeys};
