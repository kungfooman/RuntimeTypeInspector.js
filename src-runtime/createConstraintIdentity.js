/** @import {IndexedAccess} from './validateIndexedAccess.js' */
import {createTypeFromIndexedAccess} from './createTypeFromIndexedAccess.js';
import {deepEqualType              } from './deepEqualType.js';
import {deepFreeze                 } from './deepFreeze.js';
import {instantiateReference       } from './instantiateReference.js';
import {typedefs                   } from './registerTypedef.js';
import {valueKeys                  } from './valueKeys.js';
/**
 * Materializes the per-key property map for an identity mapping over an
 * unpinned constraint base: `{[MapKey in keyof ConstrainedMap]:
 * ConstrainedMap[MapKey]}` where `ConstrainedMap` is the
 * declared constraint of a never-pinned template (for example
 * `Record<string, number>`, a typedef naming one, an array, or an object
 * literal). A typedef-named constraint
 * substitutes to the bare name, so the registry is chased to the declared
 * shape first (generic references instantiate with their arguments). tsc
 * pins `ConstrainedMap` to the source shape and checks every value against the
 * constraint member, so each
 * value key resolves against the constraint: record members check against
 * the value type, array indices check against the element type, and keys
 * the constraint does not name pass as `unknown` (the inferred shape
 * simply extends the constraint with them). Keys of an `any`- or
 * `unknown`-erased base are not this helper's job: `isIdentityMapping`
 * already passes those as `unknown`. Anything that is not an identity
 * over a resolvable constraint base yields undefined, and the caller keeps
 * its existing fallback.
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
 * @example
 * const base = expandType('number[]');
 * const mapping = {type: 'mapping', iterable: {type: 'keyof', argument: base}, element: 'K', result: {type: 'indexedAccess', index: 'K', object: base}};
 * const properties = createConstraintIdentity(mapping, ['x']);
 * return properties !== undefined && properties[0] === 'number';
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
  if (value === null || typeof value !== 'object') {
    return undefined;
  }
  // Absent keys resolve to `unknown` silently: tsc passes them because the
  // inferred shape extends the constraint, so a probe-time warn here would
  // only pollute the report of a genuinely failing sibling key.
  const noop = () => undefined;
  let base = result.object;
  for (let i = 0; i < 10; i++) {
    if (typeof base === 'string') {
      // A typedef-named constraint substitutes to the bare name: the
      // registry holds the declared shape, so per-key checks read the
      // real members instead of failing on the name.
      if (!Object.prototype.hasOwnProperty.call(typedefs, base)) {
        break;
      }
      base = typedefs[base];
      continue;
    }
    if (base === null || typeof base !== 'object' || base.type !== 'reference') {
      break;
    }
    // A generic typedef reference instantiates to the declared shape,
    // exactly like tsc resolves it before checking.
    const resolved = instantiateReference(base, noop);
    if (resolved === undefined || resolved === base) {
      break;
    }
    base = resolved;
  }
  if (base === null || typeof base !== 'object') {
    return undefined;
  }
  if (base.type === 'array') {
    // An array constraint checks every index against the element type, like
    // tsc checks the inferred tuple against the constraint. Index keys are
    // canonical numbers; anything else rides along as `unknown`.
    /** @type {Record<string, import('./validateType.js').Type>} */
    const indexed = {};
    for (const key of valueKeys(value)) {
      const isIndex = key !== '' && String(Number(key)) === key;
      if (isIndex && base.elementType !== undefined) {
        indexed[key] = base.elementType;
      } else {
        indexed[key] = 'unknown';
      }
    }
    return deepFreeze(indexed);
  }
  if (base.type !== 'record' && base.type !== 'object') {
    return undefined;
  }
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
