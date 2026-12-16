/**
 * Finds the deepest AST node spanning the offset, because the hovered type
 * must come from the exact token under the cursor, not from an ancestor that
 * would widen `keysHi` back to its declaration. The walk follows the stock
 * child links so punctuation like the `=` in `type z = ...` still lands on
 * the declaration, while offsets the stock walk only reaches through trivia
 * (JSDoc typedef names live in the leading trivia of the next statement)
 * fall back to the scanner token and climb past punctuation the stock walk
 * would have skipped.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {number} offset - The character offset under the cursor.
 * @returns {import('typescript').Node|undefined} The deepest node, if any.
 * @example
 * deepestNodeAtPosition(ts, sourceFile, 5); // returns the node at offset 5
 */
export function deepestNodeAtPosition(ts, sourceFile, offset) {
  if (offset < sourceFile.pos || offset >= sourceFile.end) {
    return undefined;
  }
  let found;
  /** @param {import('typescript').Node} node */
  function visit(node) {
    if (offset >= node.pos && offset < node.end) {
      found = node;
      ts.forEachChild(node, visit);
    }
  }
  visit(sourceFile);
  if (found !== undefined) {
    const kind = found.kind;
    let leading = false;
    try {
      leading = found.getStart(sourceFile) > offset;
    } catch {
      leading = false;
    }
    const vague = found === sourceFile ||
      ts.isSourceFile(found) ||
      kind === ts.SyntaxKind.EndOfFileToken ||
      kind === ts.SyntaxKind.SyntaxList ||
      leading;
    if (vague === false) {
      return found;
    }
  } else {
    return undefined;
  }
  let token;
  try {
    token = ts.getTokenAtPosition(sourceFile, offset);
  } catch {
    return found;
  }
  if (token === undefined || token === sourceFile) {
    return found;
  }
  let node = token;
  while (node.parent !== undefined && node !== sourceFile) {
    const parent = node.parent;
    if (offset < parent.pos || offset >= parent.end) {
      break;
    }
    if ('name' in parent && parent.name === node) {
      break;
    }
    let reached = false;
    ts.forEachChild(parent, (child) => {
      if (child === node) {
        reached = true;
      }
    });
    if (reached) {
      break;
    }
    node = parent;
  }
  return node;
}
