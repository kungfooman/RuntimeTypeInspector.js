import {keyofName            } from './keyofName.js';
import {getTypeKeys          } from "./getTypeKeys.js";
import {typedefs             } from "./registerTypedef.js";
import {createTypeFromMapping} from "./createTypeFromMapping.js";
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
  let {argument} = expect;
  if (typeof argument === 'string' && typedefs[argument]) {
    argument = typedefs[argument];
  }
  if (argument && argument.type === 'mapping') {
    // Materialize mapped types (e.g. ComponentMap) before reading keys.
    // A directly self-referential mapping terminates via the missing-keys
    // fallback instead of looping: materialization needs strictly smaller types.
    const materialized = createTypeFromMapping(argument, warn);
    if (!materialized) {
      return false;
    }
    argument = materialized;
  }
  if (argument && argument.type === 'union' && Array.isArray(argument.members)) {
    // `keyof (A | B)` reads the keys common to every member: tsc
    // intersects member keys, never concatenates them, so a name counts
    // only when each member carries it. Any unresolvable member fails
    // the whole check closed, like the shared path below does.
    let common;
    for (const member of argument.members) {
      const sub = getTypeKeys(member, warn);
      if (!sub) {
        return false;
      }
      if (common === undefined) {
        common = new Set(sub);
      } else {
        for (const key of common) {
          if (!sub.includes(key)) {
            common.delete(key);
          }
        }
      }
    }
    const ret = common !== undefined && common.has(value);
    if (!ret) {
      warn(`Key '${value}' isn't in keys.`, {value});
    }
    return ret;
  }
  const keys = getTypeKeys(argument, warn);
  if (!keys) {
    return false;
  }
  // Other arguments, like `typeof` an array, list their indices as text.
  const isObject = argument?.type === 'object';
  const ret = keys.includes(isObject ? keyofName(value) : value);
  if (!ret) {
    warn(`Key '${value}' isn't in keys.`, {value, keys});
  }
  return ret;
}
export {validateKeyof};
