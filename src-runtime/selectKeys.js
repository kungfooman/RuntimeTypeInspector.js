import {coversKey  } from './coversKey.js';
import {keyofKeys  } from './keyofKeys.js';
import {recordKeys } from './recordKeys.js';
import {shapeOfKeys} from './shapeOfKeys.js';
import {typeOfKey  } from './typeOfKey.js';
/**
 * The object type that `Pick` or `Omit` leaves of another one.
 * @example
 * // input: {type: 'object', properties: {a: 'number', b: 'string'}} and "'a'"
 * selectKeys(expandType('{a: number, b: string}'), 'Omit', expandType("'a'"), console.warn);
 * // {type: 'object', properties: {b: 'string'}}
 * @param {*} shape - The object type.
 * @param {string} utility - `Pick` or `Omit`.
 * @param {*} keyType - The type of the listed keys.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {*} The object type, undefined when the keys are unknown.
 */
function selectKeys(shape, utility, keyType, warn, depth = 0) {
  const listed = recordKeys(keyType, warn, depth + 1);
  if (!listed) {
    return undefined;
  }
  const keys = utility === 'Pick' ?
    listed :
    keyofKeys(shape, warn, depth + 1).filter((key) => !coversKey(listed, key));
  return shapeOfKeys(keys, (key) => typeOfKey(shape, key));
}
export {selectKeys};
