/**
 * @import {OuterGeneric} from './abstractReferenceEntry.js'
 * @import {HeaderToken} from './headerTokens.js'
 */
/**
 * @typedef {object} AbstractDigEntry
 * @property {string} label - The crumb text.
 * @property {import('typescript').Type} type - The resolved type.
 * @property {import('typescript').Symbol} symbol - The holder handle.
 * @property {object} generic - The inputs tracking the specialization.
 * @property {Array<HeaderToken>} tokens - The alias spelling header.
 */
/**
 * Builds the abstract-view dig entry for a resolved type, deriving the
 * written arguments from the checker's own type arguments, because boxes
 * and rows both dig instantiations no reference spells: the holder behind
 * a look-through still wins through the handle, and anything without
 * parameters stays undefined for the caller's next path. A mapped
 * instantiation reports no type arguments at all, so the caller passes the
 * written reference node and texts plus argument types resolve from its
 * syntax instead.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {string} label - The crumb text.
 * @param {import('typescript').Type} type - The resolved type.
 * @param {OuterGeneric|undefined} [outer] - The enclosing view parameters with live values.
 * @param {import('typescript').Symbol|undefined} [holder] - The reference name handle, when the type alone misnames its holder.
 * @param {import('typescript').TypeReferenceNode|undefined} [node] - The written reference, when the evaluated type spread its arguments away.
 * @returns {AbstractDigEntry|undefined} The dig entry, if the target declares parameters.
 * @example
 * abstractEntry(ts, checker, 'Double<string>', doubleType, undefined, doubleSymbol);
 */
import {abstractReferenceEntry} from './abstractReferenceEntry.js';
export function abstractEntry(ts, checker, label, type, outer, holder, node) {
  const argTypes = checker.getTypeArguments(type);
  const written = argTypes.map((arg) => checker.typeToString(arg));
  const built = abstractReferenceEntry(ts, checker, type, written, outer, holder, node);
  if (built === undefined) {
    return undefined;
  }
  return {label, type, symbol: built.symbol, generic: built.generic, tokens: built.tokens};
}
