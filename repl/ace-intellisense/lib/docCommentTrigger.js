/**
 * Tells whether the cursor sits right after a lone `/**` that opens a doc
 * comment, and which span the generated comment replaces: from the slashes
 * up to the first code after that line, so a closer the editor added by
 * itself and the line break go too.
 * @param {string} text - The editor text.
 * @param {number} offset - The cursor offset.
 * @returns {{start: number, end: number}|undefined} The span, or undefined when no lone opener precedes the cursor.
 * @example
 * docCommentTrigger('/**\nfunction f() {}', 3);
 * // returns {start: 0, end: 4}
 * @example
 * docCommentTrigger('const a = 1; /**\nfunction f() {}', 16);
 * // returns undefined, code shares the line with the opener
 */
export function docCommentTrigger(text, offset) {
  const lineStart = text.lastIndexOf('\n', offset - 1) + 1;
  const before = text.slice(lineStart, offset);
  if (before.trim() !== '/**') {
    return undefined;
  }
  let lineEnd = text.indexOf('\n', offset);
  if (lineEnd === -1) {
    lineEnd = text.length;
  }
  const after = text.slice(offset, lineEnd).trim();
  if (after !== '' && after !== '*/') {
    return undefined;
  }
  const codeMatch = /\S/.exec(text.slice(lineEnd));
  if (codeMatch === null) {
    return undefined;
  }
  return {start: lineStart + before.indexOf('/**'), end: lineEnd + codeMatch.index};
}
