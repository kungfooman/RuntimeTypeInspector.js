import {unionTokens} from './unionTokens.js';
import {specProgram} from '../spec-program.js';
/**
 * Reads the type of one declared variable from a strict program with the
 * real libs.
 * @param {string} src - The demo source.
 * @param {string} name - The variable name.
 * @returns {object} The compiler API, the checker and the variable type.
 */
function variableType(src, name) {
  const {ts, checker, sourceFile} = specProgram(src);
  const variables = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.Variable);
  const symbol = variables.find((candidate) => candidate.name === name);
  const type = checker.getTypeOfSymbol(symbol);
  return {ts, checker, type};
}
/**
 * Joins token texts the way the header renders them.
 * @param {Array<{text: string}>} tokens - The tokens.
 * @returns {string} The rendered text.
 */
function joined(tokens) {
  return tokens.map((token) => token.text).join('');
}
// We want: a function member wrapped in parentheses, because without them
// `() => void | 1` reads as a function returning `void | 1`.
function testFunctionMemberGetsParentheses() {
  const src = 'declare const mixed: (() => void) | 1;';
  const {ts, checker, type} = variableType(src, 'mixed');
  const tokens = unionTokens(ts, checker, type.types, true, type, []);
  return joined(tokens) === '(() => void) | 1';
}
// We want: a whole false and true pair to become one linked boolean token
// carrying the whole type, because the pair is the boolean the user wrote.
function testBooleanPairIsOneLinkedToken() {
  const src = 'declare const flag: boolean;';
  const {ts, checker, type} = variableType(src, 'flag');
  const tokens = unionTokens(ts, checker, type.types, true, type, []);
  return tokens.length === 1 && tokens[0].text === 'boolean' && tokens[0].type === type;
}
// We want: intersections joined with `&` and kept in checker order, because
// TypeScript's display rules for unions do not apply to them.
function testIntersectionKeepsOrder() {
  const src = 'declare const both: {a: 1} & {b: 2};';
  const {ts, checker, type} = variableType(src, 'both');
  const tokens = unionTokens(ts, checker, type.types, false, type, []);
  return joined(tokens) === '{ a: 1; } & { b: 2; }';
}
export const tests = [
  testFunctionMemberGetsParentheses,
  testBooleanPairIsOneLinkedToken,
  testIntersectionKeepsOrder,
];
