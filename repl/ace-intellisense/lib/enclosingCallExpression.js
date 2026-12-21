/**
 * Finds the nearest call containing the offset, because clicking an argument
 * like `1` in `line(1, 2, 3)` should open the enclosing call dig on that
 * argument's row instead of losing the check context in a plain type dig.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {number} offset - The character offset under the cursor.
 * @returns {import('typescript').CallExpression|undefined} The enclosing call, if any.
 * @example
 * enclosingCallExpression(ts, sourceFile, 5); // returns the CallExpression around offset 5
 */
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
export function enclosingCallExpression(ts, sourceFile, offset) {
  let node = deepestNodeAtPosition(ts, sourceFile, offset);
  while (node !== undefined) {
    if (ts.isCallExpression(node)) {
      return node;
    }
    node = node.parent;
  }
  return undefined;
}
