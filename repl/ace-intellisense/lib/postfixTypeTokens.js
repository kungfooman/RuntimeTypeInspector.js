/**
 * @import {HeaderToken} from './headerTokens.js'
 */
import {headerTokens} from './headerTokens.js';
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
  const callable = type.getCallSignatures().length > 0 || type.getConstructSignatures().length > 0;
  const functionShape = callable && type.getProperties().length === 0;
  const operator = type.isUnion() || type.isIntersection();
  const booleanUnion = type.isUnion() && type.types.length === 2 && type.types.every((member) => {
    return (member.flags & ts.TypeFlags.BooleanLiteral) !== 0;
  });
  const wrapped = (operator && !booleanUnion) || functionShape;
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
