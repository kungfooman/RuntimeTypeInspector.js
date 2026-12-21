/**
 * Converts a TypeScript character offset back to an ACE row and column, so a
 * hover tooltip can anchor above the token instead of following the mouse.
 * Offsets past the end of the file clamp to the last line, which keeps the
 * anchor on screen when the cursor sits on the trailing newline.
 * @param {string} text - The full editor text.
 * @param {number} offset - The character offset from the language service.
 * @returns {{row: number, column: number}} The ACE position of the offset.
 * @example
 * offsetToRowColumn('ab\nc', 4); // returns {row: 1, column: 1}
 */
export function offsetToRowColumn(text, offset) {
  const lines = text.split(/\r?\n/);
  let lineStart = 0;
  for (let row = 0; row < lines.length; row++) {
    const lineEnd = lineStart + lines[row].length;
    if (offset >= lineStart && offset <= lineEnd) {
      return {row, column: offset - lineStart};
    }
    lineStart = lineEnd + 1;
  }
  const lastRow = lines.length - 1;
  return {row: lastRow, column: lines[lastRow].length};
}
