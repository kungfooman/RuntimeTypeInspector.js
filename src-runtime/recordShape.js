import {recordKeys } from './recordKeys.js';
import {shapeOfKeys} from './shapeOfKeys.js';
/**
 * The object type a record stands for: `Record<'a' | 'b', T>`
 * is `{a: T, b: T}`, so every key is required. A whole kind of keys next to
 * them, `Record<'a' | number, T>`, or alone becomes an index signature.
 * @example
 * // input: {type: 'record', key: {type: 'union', members: ["'a'", "'b'"]}, val: 'number'}
 * recordShape(expandType("Record<'a' | 'b', number>"));
 * // {type: 'object', properties: {a: 'number', b: 'number'}}
 * @example
 * recordShape(expandType('Record<Unregistered, number>')); // undefined
 * @param {*} type - The record type.
 * @returns {*} The object type, undefined when the keys are unknown.
 */
function recordShape(type) {
  const keys = recordKeys(type.key, () => undefined);
  if (!keys) {
    return undefined;
  }
  const {
    val = 'any',
  } = type;
  return shapeOfKeys(keys, () => val);
}
export {recordShape};
