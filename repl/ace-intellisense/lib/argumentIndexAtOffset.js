/**
 * Finds which argument holds the offset, because an argument click opens the
 * call dig with that argument's check row highlighted, while clicks on the
 * callee or between arguments open it without a highlight.
 * @param {import('typescript').CallExpression} callNode - The clicked call.
 * @param {number} offset - The character offset under the cursor.
 * @returns {number|undefined} The argument index, if the offset sits in one.
 * @example
 * argumentIndexAtOffset(callNode, 5); // returns the argument index at offset 5
 */
export function argumentIndexAtOffset(callNode, offset) {
  const found = callNode.arguments.findIndex((argument) => {
    return offset >= argument.getStart() && offset < argument.end;
  });
  if (found === -1) {
    return undefined;
  }
  return found;
}
