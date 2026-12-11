/**
 * Finds the deepest AST node spanning the offset, because the hovered type
 * must come from the exact token under the cursor, not from an ancestor that
 * would widen `keysHi` back to its declaration.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {number} offset - The character offset under the cursor.
 * @returns {import('typescript').Node|undefined} The deepest node, if any.
 * @example
 * deepestNodeAtPosition(ts, sourceFile, 5); // returns the node at offset 5
 */
export function deepestNodeAtPosition(ts, sourceFile, offset) {
  let found;
  /** @param {import('typescript').Node} node */
  function visit(node) {
    if (offset >= node.pos && offset < node.end) {
      found = node;
      ts.forEachChild(node, visit);
    }
  }
  visit(sourceFile);
  return found;
}
