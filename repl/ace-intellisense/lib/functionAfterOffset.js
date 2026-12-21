/**
 * Finds the function a doc comment at the offset would document: the
 * declaration starting at the first code after the offset, or the function
 * a variable, property or field starting there holds.
 * @param {object} ts - The TypeScript compiler API.
 * @param {object} sourceFile - The parsed file.
 * @param {number} offset - Where the comment goes.
 * @returns {object|undefined} The function like node, or undefined when the code there is no function.
 * @example
 * functionAfterOffset(ts, sourceFile('const half = (value) => value / 2;'), 0);
 * // returns the arrow function node
 */
export function functionAfterOffset(ts, sourceFile, offset) {
  const start = ts.skipTrivia(sourceFile.text, offset);
  let found;
  const visit = (node) => {
    if (found !== undefined || node.pos > start || node.end <= start) {
      return;
    }
    let candidate = node;
    if (ts.isVariableStatement(node)) {
      candidate = node.declarationList.declarations[0].initializer;
    } else if (node.initializer !== undefined && !ts.isFunctionLike(node)) {
      candidate = node.initializer;
    }
    const startsHere = node.getStart(sourceFile) === start;
    if (startsHere && candidate !== undefined && ts.isFunctionLike(candidate)) {
      found = candidate;
      return;
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(sourceFile, visit);
  return found;
}
