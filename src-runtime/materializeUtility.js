import {selectKeys          } from './selectKeys.js';
import {instantiateReference} from './instantiateReference.js';
import {resolveObjectSide   } from './resolveObjectSide.js';
/**
 * Materializes Pick/Omit/Partial/Required to object shapes for indexed access.
 * Unresolvable bases or key lists yield undefined (callers fail closed).
 * @param {*} target - Utility reference struct.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - Recursion depth.
 * @returns {import('./validateType.js').TypeObject|undefined} Object shape or undefined.
 * @example
 * // input: {type: 'reference', name: 'Pick', args: [{type: 'object', properties: {a: 'K', b: 'number'}}, '"a"']}
 * materializeUtility(expandType('Pick<{a: K, b: number}, "a">'), console.warn, 0);
 * // {type: 'object', properties: {a: 'K'}}
 */
function materializeUtility(target, warn, depth) {
  const [base, keys] = target.args ?? [];
  if (target.name === 'Partial' || target.name === 'Required') {
    const optional = target.name === 'Partial';
    const resolved = base === undefined ? undefined : resolveObjectSide(base, warn, depth + 1);
    if (!resolved || !resolved.properties) {
      return;
    }
    const properties = {};
    for (const key of Object.keys(resolved.properties)) {
      const prop = resolved.properties[key];
      properties[key] = prop && typeof prop === 'object' ? {
        ...prop,
        optional,
      } : {
        type: prop,
        optional,
      };
    }
    return {
      type: 'object',
      properties,
    };
  }
  if (base === undefined || keys === undefined) {
    return;
  }
  const resolved = resolveObjectSide(base, warn, depth + 1);
  if (!resolved || !resolved.properties) {
    return;
  }
  return selectKeys(resolved, target.name, keys, warn, depth + 1);
}
export {materializeUtility};
