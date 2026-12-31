import {readProperty, unreadable} from './readProperty.js';
import {unwrapMember} from "./unwrapMember.js";
import {literalOf   } from "./literalOf.js";
import {isArrayValue} from "./isArrayValue.js";
/**
 * Collects template inference candidates by walking a runtime value alongside
 * its UNSUBSTITUTED expected type. Only positions TypeScript itself infers
 * from yield candidates: bare occurrences, array/tuple elements, object
 * properties, index-signature values, record/map values, union/intersection
 * members, generic reference arguments and rest annotations. Positions that
 * defer or block inference yield nothing: `NoInfer<T>` subtrees, indexed
 * access, mappings, conditions, `keyof`/`typeof`, template literals and
 * function signatures (none of these can be reversed into a literal
 * candidate at runtime).
 * Only string/number/boolean literals ever become candidates; complex values
 * keep the declared constraint (fail-open, as before).
 * @param {*} value - The actual runtime value.
 * @param {*} expect - Unsubstituted expected type (template refs intact).
 * @param {{key: string, literal: string|number|boolean, value: *}[]} out - Collected candidates.
 * @returns {{key: string, literal: string|number|boolean, value: *}[]} The `out` array.
 * @example
 * collectCandidates('a', 'K');
 * // [{key: 'K', literal: '"a"', value: 'a'}]
 * // Generic reference arguments contribute too:
 * collectCandidates('x', {type: 'reference', name: 'Box', args: ['T']});
 * // [{key: 'T', literal: '"x"', value: 'x'}]
 */
function collectCandidates(value, expect, out = []) {
  if (value === unreadable) {
    return out;
  }
  if (typeof expect === 'string') {
    // Bare position (`T`, `string`, `"a"`): only unquoted names can be keys,
    // quoted strings and primitives are literals. Membership in `templates`
    // is checked by the caller, not here.
    const startsDouble = expect[0] === '"' && expect[expect.length - 1] === '"';
    const startsSingle = expect[0] === "'" && expect[expect.length - 1] === "'";
    if (expect.length >= 2 && (startsDouble || startsSingle)) {
      return out;
    }
    const literal = literalOf(value);
    if (literal !== undefined) {
      out.push({
        key: expect,
        literal,
        value,
      });
    }
    return out;
  }
  if (expect === null || typeof expect !== 'object') {
    // Numeric/boolean literal expects carry no template refs.
    return out;
  }
  // Tagged annotated atoms (`{type: 'atom', atomType: 'T', optional:
  // true}`, what annotateOptional emits for `@param {T} [a]`): the inner
  // name is the inference site.
  if (expect.type === 'atom') {
    return collectCandidates(value, expect.atomType, out);
  }
  switch (expect.type) {
    case 'object': {
      // `isArrayValue` (not `instanceof`): candidates infer from arrays
      // shared live across realms too.
      if (value === null || typeof value !== 'object' || isArrayValue(value)) {
        return out;
      }
      const {properties} = expect;
      if (properties && typeof properties === 'object') {
        for (const prop in properties) {
          collectCandidates(readProperty(value, prop), properties[prop], out);
        }
      }
      if (Array.isArray(expect.indexSignatures)) {
        for (const signature of expect.indexSignatures) {
          const isIndexed = signature && signature.type === 'indexSignature';
          if (isIndexed && signature.indexType !== undefined) {
            for (const key of Object.keys(value)) {
              collectCandidates(readProperty(value, key), signature.indexType, out);
            }
          }
        }
      }
      return out;
    }
    case 'tuple': {
      if (!isArrayValue(value) || !Array.isArray(expect.elements)) {
        return out;
      }
      for (let i = 0; i < expect.elements.length; i++) {
        collectCandidates(value[i], unwrapMember(expect.elements[i]), out);
      }
      return out;
    }
    case 'array':
      if (isArrayValue(value) && expect.elementType !== undefined) {
        for (const element of value) {
          collectCandidates(element, expect.elementType, out);
        }
      }
      return out;
    case 'reference':
      // `NoInfer<T>` blocks inference from its whole subtree (mirrors the
      // validation passthrough in validateReference, which checks the shape
      // without contributing candidates).
      if (expect.name === 'NoInfer') {
        return out;
      }
      if (Array.isArray(expect.args)) {
        for (const arg of expect.args) {
          collectCandidates(value, arg, out);
        }
      }
      return out;
    case 'promise':
    case 'set':
    case 'class':
      if (expect.elementType !== undefined) {
        collectCandidates(value, expect.elementType, out);
      }
      return out;
    case 'union':
    case 'intersection':
      if (Array.isArray(expect.members)) {
        // Superset collection across constituents (fail-open): pinning only
        // ever happens for values that already validated, so constituents
        // the value didn't match can only add widened siblings.
        for (const member of expect.members) {
          collectCandidates(value, member, out);
        }
      }
      return out;
    case 'record':
    case 'map':
      // Values only: keys are not collected (Record-key inference is a known
      // gap, documented in inspectTypeWithTemplates).
      if (value !== null && typeof value === 'object' && expect.val !== undefined) {
        for (const key of Object.keys(value)) {
          collectCandidates(readProperty(value, key), expect.val, out);
        }
      }
      return out;
    case 'rest':
      if (expect.annotation !== undefined) {
        collectCandidates(value, expect.annotation, out);
      }
      return out;
    case 'tupleMember':
      if (expect.elementType !== undefined) {
        collectCandidates(value, expect.elementType, out);
      }
      return out;
    case 'indexedAccess':
    case 'mapping':
    case 'condition':
    case 'keyof':
    case 'typeof':
    case 'templateLiteral':
    case 'function':
    case 'new':
    case 'indexSignature':
      // Deferred or non-reversible positions: never inference sites.
      return out;
    default:
      return out;
  }
}
export {collectCandidates};
