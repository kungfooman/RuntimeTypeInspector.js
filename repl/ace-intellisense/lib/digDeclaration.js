/**
 * Finds the declaration a dig crumb came from, because the preview and the
 * reveal jump both show where the type lives. The alias wins over the member
 * symbol, so digging `y` in `type y = x | 3` previews the alias line itself
 * instead of the use site the member symbol would point at.
 * @param {import('typescript').Type|undefined} type - The crumb type, if any.
 * @param {import('typescript').Symbol|undefined} symbol - The crumb handle, if any.
 * @returns {import('typescript').Declaration|undefined} The declaration, if either handle has one.
 * @example
 * digDeclaration(aliasType, undefined); // returns the alias declaration
 */
export function digDeclaration(type, symbol) {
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
