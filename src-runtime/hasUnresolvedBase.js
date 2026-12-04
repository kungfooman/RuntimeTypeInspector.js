/**
 * Reports whether a mapping result still references an erased template
 * (`any` or `unknown` left by substitution) inside a lazy position: an
 * indexed access object (`M[K]` with `M` erased) or a condition branch.
 * tsc cannot infer through those positions, so a call like
 * `takeCond({a: 1})` against `{[K in keyof M]: M[K] extends number ? ...}`
 * rejects everything; the fallback must fail closed the same way instead of
 * checking per-key against an undecidable condition. Eager positions (bare
 * `any`, unions, arrays) never trigger: `any` there is a final verdict both
 * checkers agree on.
 * @param {*} node - The mapping result subtree to scan.
 * @returns {boolean} True when a lazy position mentions an erased marker.
 * @example
 * hasUnresolvedBase({type: 'condition', checkType: {type: 'indexedAccess', index: 'K', object: 'any'}, extendsType: 'number', trueType: 'number', falseType: 'string'});
 * // true
 * hasUnresolvedBase('any');
 * // false
 */
function hasUnresolvedBase(node) {
  if (!node || typeof node !== 'object') {
    return false;
  }
  if (node.type === 'indexedAccess') {
    return node.object === 'any' || node.object === 'unknown';
  }
  if (node.type === 'keyof') {
    const arg = node.argument;
    return arg === 'any' || arg === 'unknown' || hasUnresolvedBase(arg);
  }
  if (Array.isArray(node)) {
    return node.some(hasUnresolvedBase);
  }
  return Object.values(node).some((child) => {
    if (child !== null && typeof child === 'object') {
      return hasUnresolvedBase(child);
    }
    return false;
  });
}
export {hasUnresolvedBase};
