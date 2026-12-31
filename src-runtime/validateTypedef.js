import {checkNamedType} from "./checkNamedType.js";
import {typedefs      } from "./registerTypedef.js";
import {recurse       } from "./validators.js";
/**
 * @param {*} value - The actual value that we need to validate.
 * @param {import('./validateType.js').TypeObject} expect - The supposed type information of said value.
 * @param {string} loc - String like `BoundingBox#compute`
 * @param {string} name - Name of the argument
 * @param {boolean} critical - Only `false` for unions.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {boolean} Boolean indicating if a type is correct.
 */
function validateTypedef(value, expect, loc, name, critical, warn, depth) {
  if (expect.optional && value === undefined) {
    return true;
  }
  const typedef = typedefs[expect.type];
  // `validateType` counted this step already, but a name adds no depth to the data.
  return checkNamedType(
    value,
    expect.type,
    () => recurse(value, typedef, loc, name, critical, warn, depth - 1),
  );
}
export {validateTypedef};
