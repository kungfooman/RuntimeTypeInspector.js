import {recordShape} from './recordShape.js';
import {recurse    } from "./validators.js";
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
function validateRecord(value, expect, loc, name, critical, warn, depth) {
  const {key, val} = expect;
  if (value === null || value === undefined) {
    warn(`> validateType> record> expected object, not '${value}'`);
    return false;
  }
  if (typeof value !== 'object') {
    warn(`> validateType> record> expected object, not '${value}'`);
    return false;
  }
  // `string` takes every name, so large records skip the way through a shape.
  const isText = key === 'string';
  const shape = isText ? undefined : recordShape(expect);
  if (shape) {
    return recurse(value, shape, loc, name, critical, warn, depth + 1);
  }
  for (const prop of Object.keys(value)) {
    const nameKey = `${name}['${prop}']`;
    // Other keys that are no plain list, like `Uppercase<string>`, validate
    // like a value.
    if (!isText && !recurse(prop, key, loc, nameKey, critical, warn, depth + 1)) {
      warn(`> validateType> record> key '${prop}' has an invalid type.`, {
        expect: key,
        value: prop,
      });
      return false;
    }
    const valueKey = value[prop];
    if (val === undefined) {
      continue;
    }
    const ret = recurse(valueKey, val, loc, nameKey, critical, warn, depth + 1);
    if (!ret) {
      const info = {
        expect: val,
        value: valueKey,
      };
      warn(`> validateType> record> The ${nameKey} property has an invalid type.`, info);
      return false;
    }
  }
  return true;
}
export {validateRecord};
