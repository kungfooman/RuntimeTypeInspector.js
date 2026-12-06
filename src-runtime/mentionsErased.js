/**
 * Reports whether a type subtree mentions an erased template marker: an
 * indexed access over `any` or `unknown` (what an unpinned `MapType[MapKey]` erases to),
 * or a `keyof` over `any` or `unknown`. The scan descends everywhere,
 * including inside conditions and nested mappings, because it answers the
 * conservative question "could evaluating this need the erased base". Bare
 * `any` and `unknown` strings never count: there they are final verdicts
 * both checkers agree on, not missing information.
 * @param {*} node - The type subtree to scan.
 * @returns {boolean} True when an erased marker occurs anywhere inside.
 * @example
 * mentionsErased({type: 'union', members: [{type: 'indexedAccess', index: '"a"', object: 'any'}, 'undefined']});
 * // true
 * @example
 * mentionsErased({type: 'union', members: ['number', 'undefined']});
 * // false
 */
function mentionsErased(node) {
  if (!node || typeof node !== 'object') {
    return false;
  }
  if (node.type === 'indexedAccess') {
    if (node.object === 'any' || node.object === 'unknown') {
      return true;
    }
  }
  if (node.type === 'keyof') {
    const arg = node.argument;
    if (arg === 'any' || arg === 'unknown') {
      return true;
    }
  }
  if (Array.isArray(node)) {
    return node.some(mentionsErased);
  }
  return Object.values(node).some((child) => {
    if (child !== null && typeof child === 'object') {
      return mentionsErased(child);
    }
    return false;
  });
}
export {mentionsErased};
