import {postfixTypeTokens} from './postfixTypeTokens.js';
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
// We want: a union element wrapped before the postfix, because `[]` binds
// tighter than `|` and `string | number[]` is a different type.
function testUnionElementGetsParentheses() {
  const src = 'declare const list: (string | number)[];';
  const {ts, checker, type} = variableType(src, 'list');
  const element = type.typeArguments[0];
  return joined(postfixTypeTokens(ts, checker, element, '[]', [])) === '(string | number)[]';
}
// We want: a plain element and a collapsed boolean left bare, because they
// need no grouping and TypeScript prints `boolean[]`.
function testPlainElementsStayBare() {
  const src = `declare const names: string[];
  declare const flags: boolean[];`;
  const strings = variableType(src, 'names');
  const booleans = variableType(src, 'flags');
  const stringText = joined(postfixTypeTokens(strings.ts, strings.checker, strings.type.typeArguments[0], '[]', []));
  const booleanText = joined(postfixTypeTokens(booleans.ts, booleans.checker, booleans.type.typeArguments[0], '[]', []));
  return stringText === 'string[]' && booleanText === 'boolean[]';
}
// We want: a function element wrapped too, because `() => void[]` reads
// as a function returning an array.
function testFunctionElementGetsParentheses() {
  const src = 'declare const handlers: (() => void)[];';
  const {ts, checker, type} = variableType(src, 'handlers');
  const element = type.typeArguments[0];
  return joined(postfixTypeTokens(ts, checker, element, '[]', [])) === '(() => void)[]';
}
export const tests = [
  testUnionElementGetsParentheses,
  testPlainElementsStayBare,
  testFunctionElementGetsParentheses,
];
