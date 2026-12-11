/**
 * Resolves the hovered type for a cursor offset: alias declarations resolve
 * through their declared symbol so the expansion shows the target, while
 * every other position uses the type at the deepest node, because hovering
 * the alias name itself would otherwise echo the alias instead of its shape.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {number} offset - The character offset under the cursor.
 * @param {Array<{kind: string, text: string}>} displayParts - The quick info parts.
 * @returns {import('typescript').Type|undefined} The hovered type, if any.
 * @example
 * hoverTypeAtPosition(ts, sourceFile, checker, 12, parts); // returns a Type
 */
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
export function hoverTypeAtPosition(ts, sourceFile, typeChecker, offset, displayParts) {
  if (displayParts.some(part => part.kind === 'aliasName')) {
    const aliasPart = displayParts.find(part => part.kind === 'aliasName');
    const aliasName = aliasPart === undefined ? undefined : aliasPart.text;
    if (aliasName === undefined) {
      return undefined;
    }
    const symbols = typeChecker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
    const symbol = symbols.find(candidate => candidate.name === aliasName);
    if (symbol === undefined) {
      return undefined;
    }
    return typeChecker.getDeclaredTypeOfSymbol(symbol);
  }
  const node = deepestNodeAtPosition(ts, sourceFile, offset);
  if (node === undefined) {
    return undefined;
  }
  return typeChecker.getTypeAtLocation(node);
}
