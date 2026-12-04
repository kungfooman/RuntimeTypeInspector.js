import {substituteType    } from './substituteType.js';
import {typedefConstraints} from './registerTypedef.js';
import {validators        } from './validators.js';
/**
 * Whether a generic reference may instantiate: every recorded parameter
 * constraint is checked against its argument after substituting all
 * arguments into the bound first (so a sibling reference like
 * `U extends T` reads the caller's types, not the bare names). A
 * provable violation fails the instantiation; an undecidable check lets
 * it through, matching evaluateCondition's fail-open contract (unknown
 * bounds stay permissive instead of newly rejecting). Parameters without
 * a recorded constraint always proceed.
 * @example
 * checkConstraints('Missing', ['T'], ['number'], console.warn);
 * // true
 * @param {string} name - The generic typedef name.
 * @param {string[]} params - The template parameter names.
 * @param {unknown[]} args - The reference type arguments.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {boolean} True when instantiation may proceed.
 */
function checkConstraints(name, params, args, warn) {
  const bounds = typedefConstraints[name];
  if (!bounds) {
    return true;
  }
  const decide = validators.evaluateCondition;
  for (let index = 0; index < params.length; index++) {
    const bound = bounds[index];
    if (bound === undefined || bound === null) {
      continue;
    }
    let wanted = bound;
    params.forEach((param, i) => {
      const arg = i < args.length ? args[i] : 'any';
      wanted = substituteType(wanted, param, arg, warn);
    });
    const arg = index < args.length ? args[index] : 'any';
    if (!decide) {
      warn('checkConstraints> condition support needs evaluateCondition.', {name});
      return true;
    }
    const decision = decide(arg, wanted, warn);
    if (decision === false) {
      warn('Type argument does not satisfy the parameter constraint.', {
        name,
        param: params[index],
        arg,
        bound: wanted,
      });
      return false;
    }
  }
  return true;
}
export {checkConstraints};
