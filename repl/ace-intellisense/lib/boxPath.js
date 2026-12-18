/**
 * @import {BoxToken} from './boxTokens.js'
 * @import {HeaderToken} from './headerTokens.js'
 */
/**
 * Finds the clicked box inside a formula token tree, because developing a
 * nested box in place needs its address: the member index leads to the side
 * while the part indexes below walk the nested boxes to the click. Only
 * written formula sides carry an address, so preview and probe boxes fall
 * through to undefined and keep drilling instead of developing.
 * @param {Array<BoxToken|HeaderToken>} tokens - The formula token tree.
 * @param {BoxToken|HeaderToken} target - The clicked box.
 * @returns {Array<number>|undefined} The member index plus part indexes, if the box is a formula side.
 * @example
 * boxPath(formulaTokens, doubleValueBox); // returns [0, 3] for the nested box
 * @example
 * boxPath(formulaTokens, previewBox); // returns undefined, previews keep drilling
 */
export function boxPath(tokens, target) {
  const inner = (parts) => {
    for (let index = 0; index < parts.length; index++) {
      const part = parts[index];
      if (part === target) {
        return [index];
      }
      if (part.parts !== undefined) {
        const found = inner(part.parts);
        if (found !== undefined) {
          return [index, ...found];
        }
      }
    }
    return undefined;
  };
  for (const token of tokens) {
    if (token === target) {
      return token.side === undefined ? undefined : [token.side];
    }
    if (token.side !== undefined && token.parts !== undefined) {
      const found = inner(token.parts);
      if (found !== undefined) {
        return [token.side, ...found];
      }
    }
  }
  return undefined;
}
