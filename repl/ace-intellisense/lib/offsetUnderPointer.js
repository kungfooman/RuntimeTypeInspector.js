/**
 * Converts the ACE row and column of the character under the mouse to a
 * TypeScript character offset, or nothing when no character sits there.
 * Unlike a caret position, a pointer right of the line end or below the last
 * line touches no character, so it must not fall back to the nearest token.
 * @param {string} text - The full editor text.
 * @param {number} row - The zero based ACE row under the pointer.
 * @param {number} column - The zero based ACE column of the character under the pointer.
 * @returns {number|undefined} The offset of that character, if there is one.
 * @example
 * offsetUnderPointer('ab\ncd', 1, 1); // returns 4
 * @example
 * offsetUnderPointer('ab\ncd', 0, 2); // returns undefined, right of the line end
 */
export function offsetUnderPointer(text, row, column) {
  const lines = text.split(/\r?\n/);
  if (row < 0 || row >= lines.length) {
    return undefined;
  }
  if (column < 0 || column >= lines[row].length) {
    return undefined;
  }
  let offset = 0;
  for (let index = 0; index < row; index++) {
    offset += lines[index].length + 1;
  }
  return offset + column;
}
