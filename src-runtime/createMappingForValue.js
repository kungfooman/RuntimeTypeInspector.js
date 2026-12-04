import {createTypeFromMapping} from "./createTypeFromMapping.js";
/**
 * Materializes a mapped type against a runtime value. The normal path covers
 * every resolvable iterable; when the keys are unresolvable because the
 * mapped template was never pinned by inference (for example `keyof M` with
 * `M` still `any` inside `ListenerMap<M, ...>`), the value's own keys stand
 * in for the inferred shape, matching how TypeScript infers a homomorphic
 * mapped type from its source. Non-objects never fall back: a primitive
 * cannot supply keys, so the caller keeps failing closed.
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
  const keys = Object.keys(value);
  const fallback = {
    ...expect,
    iterable: {
      type: 'union',
      members: keys.map((key) => JSON.stringify(key)),
    },
  };
  return createTypeFromMapping(fallback, warn);
}
export {createMappingForValue};
