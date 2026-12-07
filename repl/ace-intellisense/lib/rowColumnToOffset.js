/**
 * Converts an ACE cursor position to a TypeScript character offset, clamping
 * rows and columns that run past the end of the file so a hover on the last
 * line edge still resolves to a token instead of missing the language service.
 * @param {string} text - The full editor text.
 * @param {number} row - The zero based ACE row.
 * @param {number} column - The zero based ACE column.
 * @returns {number} The character offset for the language service.
 * @example
 * rowColumnToOffset('ab\nc', 5, 99); // returns 4
 */
export function rowColumnToOffset(text, row, column) {
  const lines = text.split(/\r?\n/);
  let offset = 0;
  const maxLine = lines.length - 1;
  const effectiveLine = Math.min(row, maxLine);
  for (let index = 0; index < effectiveLine; index++) {
    offset += lines[index].length + 1;
  }
  const clampedColumn = (effectiveLine < row) ? lines[effectiveLine].length : Math.min(column, lines[effectiveLine].length);
  offset += clampedColumn;
  return offset;
}
