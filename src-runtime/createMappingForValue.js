import {createConstraintIdentity} from "./createConstraintIdentity.js";
import {createTypeFromMapping   } from "./createTypeFromMapping.js";
import {hasUnresolvedBase       } from "./hasUnresolvedBase.js";
import {isIdentityMapping       } from "./isIdentityMapping.js";
import {resolveEagerUnresolved  } from "./resolveEagerUnresolved.js";
import {valueKeys               } from "./valueKeys.js";
import {deepFreeze              } from "./deepFreeze.js";
/**
 * Materializes a mapped type against a runtime value. The normal path covers
 * every resolvable iterable; when the keys are unresolvable because the
 * mapped template was never pinned by inference (for example `keyof MapType` with
 * `MapType` still `any` inside `ListenerMap<MapType, ...>`), the value's own keys stand
 * in for the inferred shape, matching how TypeScript infers a homomorphic
 * mapped type from its source. Direct identity results (`MapType[MapKey]`) pass every
 * key as `unknown` like tsc does; an identity over an unpinned constraint
 * base instead resolves every key against the constraint, with keys the
 * constraint does not name passing as `unknown` like the inferred shape
 * extending the constraint. Results that nest the erased marker
 * in a lazy position (conditionals, `keyof` over the erased base) stay
 * failing closed because tsc cannot infer through those either. Eager
 * positions (unions, arrays, object slots) never bail: tsc pins the base
 * from the source and the call always passes. A result that is itself a
 * nested mapping recurses per key, so arbitrarily deep homomorphic nesting
 * infers exactly like tsc; a nested conditional still fails closed through
 * the same lazy check. Non-objects never fall back: a primitive cannot
 * supply keys, so the caller keeps failing closed exactly as before.
 * @param {*} expect - The mapping node to materialize.
 * @param {*} value - The actual value that will be validated.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {import('./validateType.js').TypeObject|undefined} Materialized object or undefined.
 * @example
 * // input: {type: 'mapping', iterable: {type: 'keyof', argument: 'M'}, element: 'K', result: 'number'}
 * createMappingForValue({type: 'mapping', iterable: {type: 'keyof', argument: 'M'}, element: 'K', result: 'number'}, {a: 1}, () => undefined);
 * // {type: 'object', properties: {a: 'number'}, optional: false}
 */
function createMappingForValue(expect, value, warn) {
  const materialized = createTypeFromMapping(expect, warn);
  if (materialized !== undefined) {
    return materialized;
  }
  if (value === null || typeof value !== 'object') {
    return undefined;
  }
  if (expect === null || typeof expect !== 'object' || expect.iterable === undefined) {
    return undefined;
  }
  // A key variable shadowing its own iterable (`{[ShadowedMap in keyof ShadowedMap]: ...}`) is
  // degenerate: tsc scopes the name to the key everywhere and rejects every
  // call, so no fallback may invent keys for it.
  const {element, iterable} = expect;
  const isBareShadow = element !== undefined && iterable === element;
  const isKeyofShadow = element !== undefined && iterable.type === 'keyof' && iterable.argument === element;
  if (isBareShadow || isKeyofShadow) {
    return undefined;
  }
  if (isIdentityMapping(expect)) {
    /** @type {Record<string, import('./validateType.js').Type>} */
    const properties = {};
    for (const key of valueKeys(value)) {
      properties[key] = 'unknown';
    }
    return deepFreeze({
      type: 'object',
      properties,
      optional: false,
    });
  }
  const constrained = createConstraintIdentity(expect, value);
  if (constrained !== undefined) {
    return deepFreeze({
      type: 'object',
      properties: constrained,
      optional: false,
    });
  }
  if (hasUnresolvedBase(expect.result)) {
    return undefined;
  }
  if (expect.result !== null && typeof expect.result === 'object' && expect.result.type === 'mapping') {
    /** @type {Record<string, import('./validateType.js').Type>} */
    const nestedProperties = {};
    for (const key of valueKeys(value)) {
      const nested = createMappingForValue(expect.result, value[key], warn);
      if (nested === undefined) {
        return undefined;
      }
      nestedProperties[key] = nested;
    }
    return deepFreeze({
      type: 'object',
      properties: nestedProperties,
      optional: false,
    });
  }
  const fallback = {
    ...expect,
    keepDropped: true,
    result: resolveEagerUnresolved(expect.result),
    iterable: {
      type: 'union',
      members: valueKeys(value).map((key) => JSON.stringify(key)),
    },
  };
  return createTypeFromMapping(fallback, warn);
}
export {createMappingForValue};
