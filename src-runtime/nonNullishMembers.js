import {unwrapKeyedType} from './unwrapKeyedType.js';
/**
 * Lists the union members of a type that are neither `null` nor `undefined`,
 * also when names, indexed access or nested unions hide them.
 * @example
 * // input: a union of {a: string}, null and undefined
 * nonNullishMembers(expandType('({a: string} | null) | undefined'), console.warn);
 * // [{type: 'object', properties: {a: 'string'}}]
 * @example
 * nonNullishMembers('null', console.warn); // []
 * @param {*} type - The type to take apart.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {*[]} The remaining members, the type itself when it is no union.
 */
function nonNullishMembers(type, warn, depth = 0) {
  if (type === 'null' || type === 'undefined' || depth > 25) {
    return [];
  }
  /**
   * @param {*} part - A type nested in this one.
   * @returns {*[]} Its remaining members.
   */
  const read = (part) => nonNullishMembers(part, warn, depth + 1);
  if (type?.type === 'union') {
    return type.members.flatMap(read);
  }
  const unwrapped = unwrapKeyedType(type, warn);
  return unwrapped === undefined ? [type] : read(unwrapped);
}
export {nonNullishMembers};
