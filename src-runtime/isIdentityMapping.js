/**
 * Detects direct identity mappings over an erased template: `{[MapKey in keyof
 * MapType]: MapType[MapKey]}` where inference already replaced `MapType` with `any` (or `unknown`).
 * tsc infers `MapType` as the source shape for these and every value passes, so
 * the fallback materializes all value keys as `unknown` instead of failing
 * closed on the unresolvable indexed access. Anything else (nested
 * `Array<MapType[MapKey]>`, conditional results, concrete bases that already
 * materialize) is not an identity and takes the normal path.
 * @param {*} expect - The mapping node to inspect.
 * @returns {boolean} True for direct `MapType[MapKey]`-over-`keyof MapType` shapes only.
 * @example
 * isIdentityMapping({type: 'mapping', iterable: {type: 'keyof', argument: 'any'}, element: 'K', result: {type: 'indexedAccess', index: 'K', object: 'any'}});
 * // true
 * isIdentityMapping({type: 'mapping', iterable: {type: 'keyof', argument: 'any'}, element: 'K', result: 'number'});
 * // false
 */
function isIdentityMapping(expect) {
  if (!expect || typeof expect !== 'object') {
    return false;
  }
  const {iterable, element, result} = expect;
  if (!iterable || iterable.type !== 'keyof') {
    return false;
  }
  const base = iterable.argument;
  if (base !== 'any' && base !== 'unknown') {
    return false;
  }
  return !!result && typeof result === 'object' && result.type === 'indexedAccess' && result.object === base && result.index === element;
}
export {isIdentityMapping};
