/**
 * Finds the declaration a dig crumb came from, because the preview and the
 * reveal jump both show where the type lives. The clicked plain alias wins
 * over the resolved look-through, so digging `PartialTodo` previews the
 * user's own line instead of the lib `Partial` source the evaluated type
 * names. Otherwise the alias wins over the member symbol, so digging `y`
 * in `type y = x | 3` previews the alias line itself instead of the use
 * site the member symbol would point at.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Type|undefined} type - The crumb type, if any.
 * @param {import('typescript').Symbol|undefined} symbol - The crumb handle, if any.
 * @returns {import('typescript').Declaration|undefined} The declaration, if either handle has one.
 * @example
 * digDeclaration(ts, aliasType, undefined); // returns the alias declaration
 */
import {isPlainAlias} from './isPlainAlias.js';
export function digDeclaration(ts, type, symbol) {
  if (isPlainAlias(ts, symbol)) {
    const declarations = symbol.getDeclarations() ?? [];
    const own = declarations.length === 0 ? undefined : declarations[0];
    if (own !== undefined) {
      return own;
    }
  }
  if (type !== undefined && type.aliasSymbol !== undefined) {
    // A library handle may report no declarations in a partial program, so
    // missing lists fall through to the symbol instead of crashing the dig.
    const aliasDeclarations = type.aliasSymbol.getDeclarations() ?? [];
    if (aliasDeclarations.length > 0) {
      return aliasDeclarations[0];
    }
  }
  if (symbol !== undefined) {
    const symbolDeclarations = symbol.getDeclarations() ?? [];
    if (symbolDeclarations.length > 0) {
      return symbolDeclarations[0];
    }
  }
  return undefined;
}
