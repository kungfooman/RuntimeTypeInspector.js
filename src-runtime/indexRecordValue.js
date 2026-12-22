import {isKeyName  } from './isKeyName.js';
import {getTypeKeys} from "./getTypeKeys.js";
/**
 * Resolves indexing a string-keyed record by string-literal keys to its
 * value type, like tsc resolves `Record<string, number>["a"]` to `number`.
 * Only literal keys count: a bare, computed or template index resolves to
 * nothing upstream, so it stays unresolvable and the caller fails closed
 * exactly as before. Non-record objects are not this helper's job and
 * yield undefined. Never warns: the caller re-runs key resolution with
 * the real warn on the fall-through path, so any noise here would print
 * twice.
 * @param {*} object - The object side of the indexed access.
 * @param {*} index - The index side of the indexed access.
 * @returns {import('./validateType.js').Type|undefined} The record value type or undefined.
 * @example
 * const record = expandType('Record<string, number>');
 * const value = indexRecordValue(record, '"a"');
 * return value === 'number';
 * @example
 * const record = expandType('Record<string, number>');
 * return indexRecordValue(record, 'string') === undefined;
 */
function indexRecordValue(object, index) {
  if (object === null || typeof object !== 'object' || object.type !== 'record') {
    return undefined;
  }
  if (object.key !== 'string') {
    return undefined;
  }
  if (object.val === undefined) {
    return undefined;
  }
  const noop = () => undefined;
  const indexKeys = getTypeKeys(index, noop);
  if (!Array.isArray(indexKeys) || indexKeys.length === 0) {
    return undefined;
  }
  // Key resolution only ever names literals (bare names resolve to nothing
  // upstream), quoted or already stripped depending on the path, so every
  // string member counts and anything else misses.
  for (const key of indexKeys) {
    if (!isKeyName(key)) {
      return undefined;
    }
  }
  return object.val;
}
export {indexRecordValue};
