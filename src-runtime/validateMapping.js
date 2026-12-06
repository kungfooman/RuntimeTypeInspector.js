import {createMappingForValue} from "./createMappingForValue.js";
import {recurse              } from "./validators.js";
/**
 * @typedef {object} Mapping
 * @property {import('./validateType.js').Type} iterable - The iterable.
 * @property {string} element - The element.
 * @property {import('./validateType.js').Type} result - The result.
 * @property {boolean} [keepDropped] - Inference fallback keeps `as`-dropped keys.
 */
/**
 * @param {*} value - The actual value that we need to validate.
 * @param {Mapping} expect - The supposed type information of said value.
 * @param {string} loc - String like `BoundingBox#compute`
 * @param {string} name - Name of the argument
 * @param {boolean} critical - Only `false` for unions.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {boolean} Boolean indicating if a type is correct.
 */
function validateMapping(value, expect, loc, name, critical, warn, depth) {
  const tempTypeObject = createMappingForValue(expect, value, warn);
  // console.log('typedefs', typedefs);
  // console.log('typeKeys', typeKeys);
  // console.log('tempTypeObject for ' + loc, tempTypeObject);
  if (!tempTypeObject) {
    warn('validateMapping: missing tempTypeObject');
    return false;
  }
  const good = recurse(value, tempTypeObject, loc, name, critical, warn, depth + 1);
  if (!good) {
    const info = {tempTypeObject};
    warn(`validateMapping failed`, info);
    return false;
  }
  return good;
}
export {validateMapping};
