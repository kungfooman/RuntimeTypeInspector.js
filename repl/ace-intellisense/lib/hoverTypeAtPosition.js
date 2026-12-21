/**
 * Resolves the hovered type for a cursor offset by asking the checker about
 * the deepest node there. On the name of a type alias or JSDoc typedef the
 * checker answers with the declared type, so hovering the alias shows its
 * shape instead of echoing the name; everywhere else it answers with the
 * node's own type. The quick info text is deliberately not consulted: it
 * spells `const partial: Partial<Todo>`, and looking up the `Partial` it
 * names returned the generic `Partial<T>` instead of the variable's type.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {number} offset - The character offset under the cursor.
 * @returns {import('typescript').Type|undefined} The hovered type, if any.
 * @example
 * // input: const answer = 42;
 * hoverTypeAtPosition(ts, sourceFile, checker, 6); // returns the literal type 42
 */
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
export function hoverTypeAtPosition(ts, sourceFile, typeChecker, offset) {
  const node = deepestNodeAtPosition(ts, sourceFile, offset);
  if (node === undefined) {
    return undefined;
  }
  return typeChecker.getTypeAtLocation(node);
}
