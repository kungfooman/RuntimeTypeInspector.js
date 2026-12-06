import {mentionsErased} from "./mentionsErased.js";
/**
 * Reports whether a mapping result still needs an erased template base in a
 * lazy position, where tsc cannot infer and rejects every call. Only two
 * positions are lazy: a condition subtree that mentions an erased marker
 * anywhere inside (even in an eager-looking branch, the condition itself
 * blocks inference), and a `keyof` over an erased base (its keys cannot be
 * enumerated). Everywhere else the marker is eager: tsc pins the base from
 * the source object, so the call always passes and the fallback must not
 * bail. That covers bare results (handled as identity), unions like
 * `MapType[MapKey] | undefined`, arrays like `Array<MapType[MapKey]>`, and object or tuple slots.
 * Nested mappings are eager too: the fallback recurses per key instead.
 * @param {*} node - The mapping result subtree to scan.
 * @returns {boolean} True when a lazy position needs the erased base.
 * @example
 * hasUnresolvedBase({type: 'condition', checkType: {type: 'indexedAccess', index: 'K', object: 'any'}, extendsType: 'number', trueType: 'number', falseType: 'string'});
 * // true
 * @example
 * hasUnresolvedBase({type: 'union', members: [{type: 'indexedAccess', index: '"a"', object: 'any'}, 'undefined']});
 * // false
 */
function hasUnresolvedBase(node) {
  if (!node || typeof node !== 'object') {
    return false;
  }
  if (node.type === 'indexedAccess') {
    return false;
  }
  if (node.type === 'condition') {
    return mentionsErased(node);
  }
  if (node.type === 'mapping') {
    return false;
  }
  if (node.type === 'keyof') {
    const arg = node.argument;
    if (arg === 'any' || arg === 'unknown') {
      return true;
    }
    return hasUnresolvedBase(arg);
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
