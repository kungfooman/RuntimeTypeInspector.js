/**
 * @import {HeaderToken} from './headerTokens.js'
 */
import {headerTokens} from './headerTokens.js';
import {postfixNeedsParens} from './postfixNeedsParens.js';
/**
 * Spells a type followed by a postfix (`[]` for an array, `?` for an
 * unnamed optional tuple element) as header tokens, because a postfix binds
 * tighter than `|`, `&` and `=>`: an array of `string | number` must read
 * `(string | number)[]`, while `string | number[]` is a different type, and
 * TypeScript spells an optional element of `2 | undefined` as
 * `(2 | undefined)?` for the same reason. The type stays one clickable
 * stretch inside the parentheses.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Type} type - The type the postfix applies to.
 * @param {string} postfix - The postfix, `[]` or `?`.
 * @param {Array<import('typescript').Type>} ancestry - The ancestor types for cycle guarding.
 * @returns {Array<HeaderToken>} The tokens of the type, ending in the postfix.
 * @example
 * // input: type List = (string | number)[];
 * postfixTypeTokens(ts, checker, listElementType, '[]', []); // returns tokens joining to '(string | number)[]'
 */
export function postfixTypeTokens(ts, checker, type, postfix, ancestry) {
  const wrapped = postfixNeedsParens(ts, type);
  /** @type {Array<HeaderToken>} */
  const tokens = [];
  if (wrapped) {
    tokens.push({text: '('});
  }
  tokens.push(...headerTokens(ts, checker, type, undefined, ancestry));
  if (wrapped) {
    tokens.push({text: ')'});
  }
  tokens.push({text: postfix});
  return tokens;
}
