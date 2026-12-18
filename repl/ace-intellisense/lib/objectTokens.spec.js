import {objectTokens} from './objectTokens.js';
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
// We want: modifiers and the method form on one line for a nested object,
// because `{ a: number; b: string; m: () => void; }` drops all three.
function testInlineObjectModifiers() {
  const src = 'declare const lit: {a?: number, readonly b: string, m(): void};';
  const {ts, checker, type} = variableType(src, 'lit');
  const text = joined(objectTokens(ts, checker, type, false, []));
  return text === '{ a?: number | undefined; readonly b: string; m(): void; }';
}
// We want: the viewed root one member per line, because a wide object needs
// vertical space more than one long line.
function testRootTakesOneLinePerMember() {
  const src = 'declare const lit: {a: 1, b: 2};';
  const {ts, checker, type} = variableType(src, 'lit');
  return joined(objectTokens(ts, checker, type, true, [])) === '{\n  a: 1;\n  b: 2;\n}';
}
// We want: each method overload as its own member with a linked name,
// because TypeScript prints overloads that way and every name digs the
// method.
function testMethodOverloadsRepeatTheName() {
  const src = 'declare const over: {m(a: string): number; m(a: number): string};';
  const {ts, checker, type} = variableType(src, 'over');
  const tokens = objectTokens(ts, checker, type, false, []);
  const names = tokens.filter((token) => token.link === 'property');
  return (
    joined(tokens) === '{ m(a: string): number; m(a: number): string; }' &&
    names.length === 2 &&
    names.every((token) => token.symbol !== undefined && token.symbol.name === 'm')
  );
}
export const tests = [
  testInlineObjectModifiers,
  testRootTakesOneLinePerMember,
  testMethodOverloadsRepeatTheName,
];
