import {resolveTypeBinding} from './resolveTypeBinding.js';
import {typeKeywords      } from './typeKeywords.js';
import {simplifyType      } from './simplifyType.js';
import {jsonWithRef       } from './jsonWithRef.js';
/**
 * Serializes an expanded type, attaching the live in-scope binding next
 * to nominal names. Two shapes: a bare name that resolves lexically
 * (`Vec` with `class Vec` in scope) becomes an explicit reference node
 * (`{type: 'reference', name: 'Vec', args: [], ref: Vec}`); a `reference`
 * node from a generic spelling (`Box<T>`) gains `ref` the same way.
 * Minifiers rename the binding but keep binding-use consistent, so `ref`
 * survives while `constructor.name` does not. Unresolvable names
 * (externals, circular imports, template params) serialize exactly as
 * before and take the name-based fallback at runtime.
 * @param {*} type - The expanded type to serialize.
 * @param {object[]} parents - The ancestor chain, root-first.
 * @param {object} node - The function node carrying the check.
 * @returns {string} JSON with the live `ref` spliced in.
 * @example
 * typeSourceWithRefs('Vec', [{type: 'Program', body: []}], {type: 'X'});
 * // '"Vec"' pretty-printed, no binding in scope
 */
function typeSourceWithRefs(type, parents, node) {
  const simplified = simplifyType(type);
  if (typeof simplified === 'string') {
    if (typeKeywords.has(simplified)) {
      return JSON.stringify(simplified);
    }
    const ref = resolveTypeBinding(parents, node, simplified);
    if (ref === undefined) {
      return JSON.stringify(simplified, null, 2);
    }
    return jsonWithRef({
      type: 'reference',
      name: simplified,
      args: [],
    }, ref);
  }
  const isNamedReference = simplified && typeof simplified === 'object' &&
    simplified.type === 'reference' && typeof simplified.name === 'string';
  if (isNamedReference) {
    const ref = resolveTypeBinding(parents, node, simplified.name);
    if (ref !== undefined) {
      return jsonWithRef(simplified, ref);
    }
  }
  return JSON.stringify(simplified, null, 2);
}
export {typeSourceWithRefs};
