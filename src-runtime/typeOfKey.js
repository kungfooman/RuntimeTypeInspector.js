import {matchIndexSignature} from './matchIndexSignature.js';
/**
 * The type an object type has behind a key or a whole kind of keys.
 * @example
 * // input: {type: 'object', properties: {a: 'number'}}
 * typeOfKey(expandType('{a: number}'), 'a'); // 'number'
 * @example
 * typeOfKey(expandType('{[name: string]: number}'), {atomType: 'string'}); // 'number'
 * typeOfKey(expandType('{a: number}'), 'b'); // undefined
 * @param {*} shape - The object type.
 * @param {*} key - A name, a number or a whole kind of keys.
 * @returns {*} The type, undefined without such a key.
 */
function typeOfKey(shape, key) {
  if (typeof key !== 'object') {
    const {properties} = shape;
    const isNamed = properties && Object.hasOwn(properties, key);
    return isNamed ? properties[key] : matchIndexSignature(shape, String(key))?.indexType;
  }
  // A signature covers a kind when it covers a member of it. The empty text
  // is no number, and `0` is the one text that fits every open template part.
  const sample = key.quasis?.join('0') ?? (key.atomType === 'number' ? '0' : '');
  return matchIndexSignature(shape, sample)?.indexType;
}
export {typeOfKey};
