import {isFunctionShape} from './isFunctionShape.js';
/**
 * Tells whether a type must be wrapped in parentheses before a postfix
 * (`[]` for an array, `?` for an unnamed optional tuple element), because
 * the postfix binds tighter than `|`, `&` and `=>`: an array of
 * `string | number` is `(string | number)[]`, while `string | number[]` is
 * a different type. A `false | true` pair is exempt, since it spells as
 * the single word `boolean`.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Type} type - The type the postfix applies to.
 * @returns {boolean} True when the spelled type needs grouping.
 * @example
 * // input: type List = (string | number)[];
 * postfixNeedsParens(ts, listElementType); // returns true
 * @example
 * // input: type Flags = boolean[];
 * postfixNeedsParens(ts, flagsElementType); // returns false
 */
export function postfixNeedsParens(ts, type) {
  if (type.isIntersection() || isFunctionShape(type)) {
    return true;
  }
  if (!type.isUnion()) {
    return false;
  }
  const booleanPair = type.types.length === 2 && type.types.every((member) => {
    return (member.flags & ts.TypeFlags.BooleanLiteral) !== 0;
  });
  return !booleanPair;
}
