import {collectCandidates} from './collectCandidates.js';
import {substituteType   } from './substituteType.js';
import {recurse          } from './validators.js';
import {widenLiteral     } from './widenLiteral.js';
/**
 * The template candidates of one argument. An argument always fits what is
 * inferred from itself, so candidates that contradict it are left out: the
 * first element of `[1, 'a']` or `[undefined, 1]` does not speak for the rest.
 * @param {*} value - The argument.
 * @param {*} expect - The expected type with its template names.
 * @returns {{key: string, literal: string|number|boolean, value: *}[]} The candidates.
 * @example
 * argumentCandidates([1, 2], expandType('T[]')).length; // 2
 * argumentCandidates([1, 'a'], expandType('T[]')).length; // 0
 */
function argumentCandidates(value, expect) {
  const candidates = collectCandidates(value, expect);
  if (!candidates.length || value === null || typeof value !== 'object') {
    return candidates;
  }
  const noop = () => undefined;
  const bases = {};
  for (const {key, literal} of candidates) {
    bases[key] ??= widenLiteral(literal);
  }
  const keys = Object.keys(bases);
  const own = keys.reduce((type, key) => substituteType(type, key, bases[key], noop), expect);
  return recurse(value, own, '', '', false, noop, 0) ? candidates : [];
}
export {argumentCandidates};
