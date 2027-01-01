import {coversKey} from './coversKey.js';
import {keyofKeys} from './keyofKeys.js';
/**
 * @typedef {object} Keyof
 * @property {'keyof'} iterable - The type.
 * @property {import('./validateType.js').Type} argument - The argument.
 */
/**
 * @param {*} value - The actual value that we need to validate.
 * @param {*} expect - The supposed type information of said value.
 * @param {string} loc - String like `BoundingBox#compute`
 * @param {string} name - Name of the argument
 * @param {boolean} critical - Only `false` for unions.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {boolean} Boolean indicating if a type is correct.
 */
function validateKeyof(value, expect, loc, name, critical, warn, depth) {
  const keys = keyofKeys(expect.argument, warn);
  if (!keys) {
    return false;
  }
  const ret = ['string', 'number'].includes(typeof value) && coversKey(keys, value);
  if (!ret) {
    warn(`Key '${value}' isn't in keys.`, {value, keys});
  }
  return ret;
}
export {validateKeyof};
