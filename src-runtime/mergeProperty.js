import {deepEqualType} from './deepEqualType.js';
/**
 * Whether a property may be missing.
 * @param {*} type - The type of the property.
 * @returns {boolean} True for an optional property.
 */
const isOptional = (type) => Boolean(type && typeof type === 'object' && type.optional);
/**
 * Combines the types that the members of a union or an intersection give to
 * the same property. In a union the property has one of the types, and in an
 * intersection it has all of them.
 * @param {'union'|'intersection'} type - How the members are combined.
 * @param {*} first - The type in the earlier members.
 * @param {*} second - The type in the next member.
 * @returns {*} The combined type.
 * @example
 * mergeProperty('union', 1, 2); // {type: 'union', members: [1, 2], optional: false}
 */
function mergeProperty(type, first, second) {
  if (deepEqualType(first, second)) {
    return first;
  }
  const both = isOptional(first) && isOptional(second);
  const either = isOptional(first) || isOptional(second);
  return {
    type,
    members: [first, second],
    optional: type === 'union' ? either : both,
  };
}
export {mergeProperty};
