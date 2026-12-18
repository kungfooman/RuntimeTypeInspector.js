/**
 * @import {HeaderToken} from './headerTokens.js'
 */
import {headerTokens} from './headerTokens.js';
import {unionDisplayMembers} from './unionDisplayMembers.js';
/**
 * Spells union or intersection members as header tokens with TypeScript's
 * own union display order (see `unionDisplayMembers`), so
 * `number | undefined` reads the way every hover shows it and a full
 * `false | true` reads `boolean`. A function member is wrapped in
 * parentheses, since `() => void | 1` would read as a function returning
 * `void | 1` while the type is `(() => void) | 1`.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {ReadonlyArray<import('typescript').Type>} members - The members to spell, in checker order.
 * @param {boolean} isUnion - True for `|`, false for `&`.
 * @param {import('typescript').Type|undefined} whole - The whole type, linked when it collapses to one name.
 * @param {Array<import('typescript').Type>} ancestry - The ancestor types for cycle guarding.
 * @returns {Array<HeaderToken>} The tokens of the members with their separators.
 * @example
 * // input: type Mixed = (() => void) | 1;
 * unionTokens(ts, checker, mixedType.types, true, mixedType, []);
 * // returns tokens joining to '(() => void) | 1'
 */
export function unionTokens(ts, checker, members, isUnion, whole, ancestry) {
  const shown = isUnion ? unionDisplayMembers(ts, checker, members) : [...members];
  if (shown.length === 1 && shown[0] === checker.getBooleanType()) {
    const symbol = whole === undefined ? undefined : whole.aliasSymbol;
    return [{text: 'boolean', link: 'type', type: whole, symbol}];
  }
  const separator = isUnion ? ' | ' : ' & ';
  /** @type {Array<HeaderToken>} */
  const tokens = [];
  shown.forEach((member, index) => {
    if (index > 0) {
      tokens.push({text: separator});
    }
    if (member === checker.getBooleanType()) {
      tokens.push({text: 'boolean', link: 'type', type: member});
      return;
    }
    const callable = (
      member.getCallSignatures().length > 0 ||
      member.getConstructSignatures().length > 0
    );
    const functionShape = callable && member.getProperties().length === 0;
    if (functionShape) {
      tokens.push({text: '('});
    }
    tokens.push(...headerTokens(ts, checker, member, undefined, ancestry));
    if (functionShape) {
      tokens.push({text: ')'});
    }
  });
  return tokens;
}
