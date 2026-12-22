import {isNumericName} from './isNumericName.js';
/**
 * Remembers on a rebuilt object type which numeric names are text, so
 * `keyof` still tells `'0'` from `0` after a utility type copied the shape.
 * @example
 * withQuotedKeys({type: 'object', properties: {0: 'string'}}, ['0']);
 * // {type: 'object', properties: {0: 'string'}, quotedKeys: ['0']}
 * @example
 * withQuotedKeys({type: 'object', properties: {a: 'string'}}, ['a', 'gone']);
 * // {type: 'object', properties: {a: 'string'}}
 * @param {*} shape - The object type.
 * @param {(string|number)[]} keys - Keys by kind, others are ignored.
 * @returns {*} The shape, or a copy that names its quoted numeric keys.
 */
function withQuotedKeys(shape, keys) {
  const quotedKeys = keys.filter((key) => (
    typeof key === 'string' &&
    isNumericName(key) &&
    Object.hasOwn(shape.properties, key)
  ));
  if (!quotedKeys.length) {
    return shape;
  }
  return {
    ...shape,
    quotedKeys,
  };
}
export {withQuotedKeys};
