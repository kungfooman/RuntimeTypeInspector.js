/**
 * @typedef {object} SyntaxTarget
 * @property {Array<{name: string, symbol: import('typescript').Symbol|undefined}>} params - One handle per tracked input.
 * @property {Array<string>} args - The input texts, positionally.
 * @property {readonly import('typescript').Type[]} argTypes - The evaluated inputs, positionally.
 */
/**
 * @typedef {object} SyntaxRow
 * @property {string} label - The row text the sidebar shows.
 * @property {string} kind - The row kind the sidebar shows.
 * @property {import('typescript').Symbol|undefined} symbol - The handle, if any.
 * @property {import('typescript').Type} type - The type the row digs into.
 * @property {Array<import('./boxTokens.js').BoxToken>|undefined} [parts] - The nested boxes, for the way down.
 * @property {SyntaxTarget|undefined} [generic] - The tracked inputs, for the way down.
 */
/**
 * Builds dig rows from a box's written parts, because a mapped body like
 * `[P in K]: T[P]` resolves to an unbound type with no members while its
 * syntax stays fruitful: parameters link their bound argument, typed parts
 * dig their shape with their own boxes attached for the way down, and plain
 * text never becomes a row. Parts identical to the whole are skipped, so a
 * bare name falls back to its resolved view instead of looping.
 * @param {import('./boxTokens.js').BoxToken} token - The whole box that was clicked.
 * @param {SyntaxTarget|undefined} generic - The tracked inputs, if any.
 * @returns {Array<SyntaxRow>} One row per diggable part.
 * @example
 * syntaxRows(mappedToken, generic); // returns the K bound row and the T[P] row
 */
export function syntaxRows(token, generic) {
  if (token.parts === undefined) {
    return [];
  }
  /** @type {Array<SyntaxRow>} */
  const rows = [];
  token.parts.forEach((part) => {
    if (part.param !== undefined && generic !== undefined) {
      const argType = generic.argTypes[part.param];
      if (argType !== undefined) {
        const target = generic.params[part.param];
        const bound = target.name + ' = ' + generic.args[part.param];
        rows.push({label: bound, kind: 'typeparam', symbol: target.symbol, type: argType});
      }
    } else if (part.type !== undefined && part.type !== token.type) {
      const firstLine = part.text.split('\n')[0];
      const label = firstLine === part.text ? part.text : firstLine + '...';
      rows.push({
        label,
        kind: 'type',
        symbol: part.symbol,
        type: part.type,
        parts: part.parts,
        generic,
      });
    }
  });
  return rows;
}
