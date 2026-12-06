/**
 * Rewrites erased template markers in eager positions to `unknown`. An
 * unpinned `MapType[MapKey]` erases to an indexed access over `any` (or `unknown`); in
 * eager positions (a union member like `MapType[MapKey] | undefined`, an array element,
 * an object slot, or the bare result) tsc pins the base from the source
 * object, so the value always satisfies that slot and `unknown` is exactly
 * right. Lazy subtrees are returned untouched: conditions and `keyof` nodes
 * need the base to evaluate, and nested mappings recurse per key in
 * `createMappingForValue` instead. The input is never mutated: every
 * rewritten level is a fresh object, so frozen expectation nodes stay intact.
 * @param {*} node - The mapping result subtree to rewrite.
 * @returns {*} The subtree with eager erased markers as `unknown`.
 * @example
 * resolveEagerUnresolved({type: 'union', members: [{type: 'indexedAccess', index: '"a"', object: 'any'}, 'undefined']});
 * // {type: 'union', members: ['unknown', 'undefined']}
 * @example
 * resolveEagerUnresolved({type: 'condition', checkType: {type: 'indexedAccess', index: 'K', object: 'any'}, extendsType: 'number', trueType: 'number', falseType: 'string'});
 * // {type: 'condition', checkType: {type: 'indexedAccess', index: 'K', object: 'any'}, extendsType: 'number', trueType: 'number', falseType: 'string'}
 */
function resolveEagerUnresolved(node) {
  if (node === null || typeof node !== 'object') {
    return node;
  }
  if (node.type === 'condition' || node.type === 'mapping' || node.type === 'keyof') {
    return node;
  }
  if (node.type === 'indexedAccess' && (node.object === 'any' || node.object === 'unknown')) {
    return 'unknown';
  }
  if (Array.isArray(node)) {
    return node.map(resolveEagerUnresolved);
  }
  const out = {};
  for (const [key, child] of Object.entries(node)) {
    if (child !== null && typeof child === 'object') {
      out[key] = resolveEagerUnresolved(child);
    } else {
      out[key] = child;
    }
  }
  return out;
}
export {resolveEagerUnresolved};
