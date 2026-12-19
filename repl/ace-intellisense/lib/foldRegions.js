/** @import {HeaderToken} from './headerTokens.js' */
/**
 * @typedef {object} FoldRegion
 * @property {number} open - The index of the token that opens the bracket.
 * @property {number} close - The index of the token that closes it.
 * @property {number} depth - How many brackets enclose this one.
 * @property {string} noun - What the items are called: members, elements or params.
 * @property {Array<number>} separators - The indices of the item separators
 * on the region's own level, so nested lists never count as its items.
 */
/**
 * @typedef {object} FoldLayout
 * @property {Array<FoldRegion>} regions - Every bracket pair with content, inner first.
 * @property {Array<number>} rootSeparators - The `|` and `&` separators outside every bracket.
 */
/**
 * The nouns of the bracket kinds a header spells, which are also the only
 * characters that open a region.
 */
const nouns = {
  '{': 'members',
  '[': 'elements',
  '(': 'params',
};
/**
 * The closing character of every opening one.
 */
const closers = {
  '}': '{',
  ']': '[',
  ')': '(',
};
/**
 * Finds the bracket structure of header tokens, so a long type can fold
 * along its shape instead of being cut after a number of characters. Only
 * plain punctuation tokens count: a linked name or a whole function box is
 * one atom whose text may hold any bracket, like the string literal `"{"`.
 * Angle brackets never count, because the type parameters
 * of a signature hold no list worth folding and the arrow `=>` contains a
 * `>` that closes nothing. A parameter list closes with `) => ` or `): `,
 * so a lone `)` marks grouping parens, which are no list. Items are
 * separated by `;` in objects, by `,` in tuples and parameter lists, and by
 * `|` or `&` outside every bracket.
 * @param {Array<HeaderToken>} tokens - The header tokens of one type.
 * @returns {FoldLayout} The regions and the top level separators.
 * @example
 * // input: [{text: '['}, {text: 'string', link: 'type'}, {text: ', '}, {text: 'number', link: 'type'}, {text: ']'}]
 * foldRegions(headerTokens(ts, checker, pairType));
 * // returns {regions: [{open: 0, close: 4, depth: 0, noun: 'elements', separators: [2]}], rootSeparators: []}
 */
export function foldRegions(tokens) {
  /** @type {Array<{open: number, bracket: string, separators: Array<number>}>} */
  const stack = [];
  /** @type {Array<FoldRegion>} */
  const regions = [];
  /** @type {Array<number>} */
  const rootSeparators = [];
  tokens.forEach((token, index) => {
    const atom = (
      token.link !== undefined ||
      token.parts !== undefined ||
      token.param !== undefined
    );
    if (atom) {
      return;
    }
    const {text} = token;
    const top = stack[stack.length - 1];
    const trimmed = text.trim();
    if (top === undefined) {
      if (trimmed === '|' || trimmed === '&') {
        rootSeparators.push(index);
      }
    } else if (top.bracket === '{') {
      if (trimmed === ';') {
        top.separators.push(index);
      }
    } else if (trimmed === ',') {
      top.separators.push(index);
    }
    for (const character of text) {
      if (nouns[character] !== undefined) {
        stack.push({open: index, bracket: character, separators: []});
        continue;
      }
      const opener = closers[character];
      if (opener === undefined) {
        continue;
      }
      // Punctuation tokens come from the header builders and always nest
      // properly, so the closer matches the innermost open bracket.
      const frame = stack.pop();
      if (frame === undefined) {
        continue;
      }
      // A bracket that opens and closes in one token, like the `[]` of an
      // array, holds nothing to fold, and a lone `)` closes grouping parens
      // like `(string | number)[]`, which hold one type and no list.
      if (frame.open === index || text === ')') {
        continue;
      }
      regions.push({
        open: frame.open,
        close: index,
        depth: stack.length,
        noun: nouns[opener],
        separators: frame.separators,
      });
    }
  });
  return {regions, rootSeparators};
}
