import {coversKey     } from './coversKey.js';
import {recordKeys    } from './recordKeys.js';
import {withQuotedKeys} from './withQuotedKeys.js';
/**
 * The object type a record with fixed keys stands for: `Record<'a' | 'b', T>`
 * is `{a: T, b: T}`, so every key is required. A whole kind of keys next to
 * them, `Record<'a' | number, T>`, becomes an index signature.
 * @example
 * // input: {type: 'record', key: {type: 'union', members: ["'a'", "'b'"]}, val: 'number'}
 * recordShape(expandType("Record<'a' | 'b', number>"));
 * // {type: 'object', properties: {a: 'number', b: 'number'}}
 * @example
 * recordShape(expandType('Record<string, number>')); // undefined, any key fits
 * @param {*} type - The record type.
 * @returns {*} The object type, undefined when no key is fixed or the keys are unknown.
 */
function recordShape(type) {
  const keys = recordKeys(type.key, () => undefined);
  if (!keys) {
    return undefined;
  }
  const {
    val = 'any',
  } = type;
  const open = keys.filter((key) => typeof key === 'object');
  const fixed = keys.filter((key) => !coversKey(open, key));
  if (open.length && !fixed.length) {
    return undefined;
  }
  const shape = {
    type: 'object',
    properties: Object.fromEntries(fixed.map((key) => [key, val])),
  };
  if (open.length) {
    shape.indexSignatures = open.map(({atomType}) => ({
      type: 'indexSignature',
      indexType: val,
      indexParameters: [{
        type: 'parameter',
        paramType: atomType,
        name: 'key',
      }],
    }));
  }
  return withQuotedKeys(shape, fixed);
}
export {recordShape};
