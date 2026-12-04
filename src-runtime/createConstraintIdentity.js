/** @import {IndexedAccess} from './validateIndexedAccess.js' */
import {createTypeFromIndexedAccess} from './createTypeFromIndexedAccess.js';
import {deepEqualType              } from './deepEqualType.js';
import {deepFreeze                 } from './deepFreeze.js';
import {valueKeys                  } from './valueKeys.js';
/**
 * Materializes the per-key property map for an identity mapping over an
 * unpinned constraint base: `{[K in keyof C]: C[K]}` where `C` is the
 * declared constraint of a never-pinned template (for example
 * `Record<string, number>` or an object literal from
 * `@template {{a: number}} M`). tsc pins `M` to the source shape and
 * checks every value against the constraint member, so each value key
 * resolves against the constraint and keys the constraint does not name
 * pass as `unknown` (the inferred shape simply extends the constraint
 * with them). Keys of an `any`- or `unknown`-erased base are not this
 * helper's job: `isIdentityMapping` already passes those as `unknown`.
 * Anything that is not an identity over a record or object base yields
 * undefined, and the caller keeps its existing fallback.
 * @param {*} expect - The mapping node to materialize.
 * @param {*} value - The actual value that will be validated.
 * @returns {Record<string, import('./validateType.js').Type>|undefined} Property map or undefined.
 * @example
 * const base = expandType('Record<string, number>');
 * const mapping = {type: 'mapping', iterable: {type: 'keyof', argument: base}, element: 'K', result: {type: 'indexedAccess', index: 'K', object: base}};
 * const properties = createConstraintIdentity(mapping, {a: 1});
 * return properties !== undefined && properties.a === 'number';
 * @example
 * const base = expandType('{a: number}');
 * const mapping = {type: 'mapping', iterable: {type: 'keyof', argument: base}, element: 'K', result: {type: 'indexedAccess', index: 'K', object: base}};
 * const properties = createConstraintIdentity(mapping, {a: 1, b: 2});
 * return properties !== undefined && properties.b === 'unknown';
 */
function createConstraintIdentity(expect, value) {
  if (expect === null || typeof expect !== 'object') {
    return undefined;
  }
  const {element, iterable, result} = expect;
  if (iterable === null || typeof iterable !== 'object' || iterable.type !== 'keyof') {
    return undefined;
  }
  if (result === null || typeof result !== 'object' || result.type !== 'indexedAccess') {
    return undefined;
  }
  if (result.index !== element) {
    return undefined;
  }
  if (!deepEqualType(iterable.argument, result.object)) {
    return undefined;
  }
  const base = result.object;
  if (base === null || typeof base !== 'object') {
    return undefined;
  }
  if (base.type !== 'record' && base.type !== 'object') {
    return undefined;
  }
  // Absent keys resolve to `unknown` silently: tsc passes them because the
  // inferred shape extends the constraint, so a probe-time warn here would
  // only pollute the report of a genuinely failing sibling key.
  const noop = () => undefined;
  /** @type {Record<string, import('./validateType.js').Type>} */
  const properties = {};
  for (const key of valueKeys(value)) {
    /** @type {IndexedAccess} */
    const probe = {
      type: 'indexedAccess',
      index: JSON.stringify(key),
      object: base,
    };
    const created = createTypeFromIndexedAccess(probe, noop);
    if (created === undefined) {
      properties[key] = 'unknown';
    } else {
      properties[key] = created;
    }
  }
  return deepFreeze(properties);
}
export {createConstraintIdentity};
