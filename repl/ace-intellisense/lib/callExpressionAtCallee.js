/**
 * Finds the call whose callee name spans the offset, because clicking the
 * function name in `line(1, 1, -0.5)` should dig into the call itself, while
 * clicking an argument keeps the plain type dig of that argument's value.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {number} offset - The character offset under the cursor.
 * @returns {import('typescript').CallExpression|undefined} The call when the offset sits on its callee.
 * @example
 * callExpressionAtCallee(ts, sourceFile, 5); // returns the CallExpression at offset 5
 */
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
export function callExpressionAtCallee(ts, sourceFile, offset) {
  let node = deepestNodeAtPosition(ts, sourceFile, offset);
  while (node !== undefined) {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      if (offset >= callee.getStart() && offset < callee.end) {
        return node;
      }
      return undefined;
    }
    node = node.parent;
  }
  return undefined;
}
