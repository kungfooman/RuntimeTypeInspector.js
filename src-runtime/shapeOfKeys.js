import {coversKey     } from './coversKey.js';
import {withQuotedKeys} from './withQuotedKeys.js';
/**
 * Builds an object type from a list of keys. Single keys become properties
 * and whole kinds of keys index signatures, which take in the single keys of
 * their kind.
 * @example
 * // input: ['a', {atomType: 'number'}]
 * shapeOfKeys(recordKeys(expandType("'a' | number"), console.warn), () => 'string');
 * // {type: 'object', properties: {a: 'string'}, indexSignatures: [{type: 'indexSignature',
 * //  indexType: 'string', indexParameters: [{type: 'parameter', paramType: 'number', name: 'key'}]}]}
 * @param {*[]} keys - The keys.
 * @param {(key: *) => *} typeOf - Gives the type behind a key, undefined to leave it out.
 * @returns {*} The object type.
 */
function shapeOfKeys(keys, typeOf) {
  const typed = keys.filter((key) => typeOf(key) !== undefined);
  const open = typed.filter((key) => typeof key === 'object');
  const fixed = typed.filter((key) => !coversKey(open, key));
  const shape = {
    type: 'object',
    properties: Object.fromEntries(fixed.map((key) => [key, typeOf(key)])),
    ...open.length ? {
      indexSignatures: open.map((key) => ({
        type: 'indexSignature',
        indexType: typeOf(key),
        indexParameters: [{
          type: 'parameter',
          paramType: key.atomType ?? key,
          name: 'key',
        }],
      })),
    } : {},
  };
  return withQuotedKeys(shape, fixed);
}
export {shapeOfKeys};
