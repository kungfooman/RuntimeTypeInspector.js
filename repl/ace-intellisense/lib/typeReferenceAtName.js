/**
 * Finds the type reference whose name spans the offset, because clicking
 * `Pick` in `Pick<Todo, "title" | "completed">` should dig into the
 * instantiation with its inputs tracked, while clicking an argument keeps
 * the plain type dig of that argument's own type.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {number} offset - The character offset under the cursor.
 * @returns {import('typescript').TypeReferenceNode|undefined} The reference when the offset sits on its name.
 * @example
 * typeReferenceAtName(ts, sourceFile, 5); // returns the TypeReferenceNode at offset 5
 */
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
export function typeReferenceAtName(ts, sourceFile, offset) {
  let node = deepestNodeAtPosition(ts, sourceFile, offset);
  while (node !== undefined) {
    if (ts.isTypeReferenceNode(node)) {
      const name = node.typeName;
      if (offset >= name.getStart() && offset < name.end) {
        return node;
      }
      return undefined;
    }
    node = node.parent;
  }
  return undefined;
}
