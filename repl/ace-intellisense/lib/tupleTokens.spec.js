import {tupleTokens} from './tupleTokens.js';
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
// We want: labels, optional and rest elements spelled from the tuple
// target, because `[1, 2, 3]` is a different type than the one written.
function testLabeledOptionalRestTuple() {
  const src = 'declare const tuple: [a: 1, b?: 2, ...rest: 3[]];';
  const {ts, checker, type} = variableType(src, 'tuple');
  return joined(tupleTokens(ts, checker, type, [])) === '[a: 1, b?: 2 | undefined, ...rest: 3[]]';
}
// We want: an unnamed optional element of a union type in parentheses
// before its `?`, because that is how TypeScript keeps the `?` on the
// element instead of the last member.
function testUnnamedOptionalUnionElement() {
  const src = 'declare const pair: [1, 2?];';
  const {ts, checker, type} = variableType(src, 'pair');
  return joined(tupleTokens(ts, checker, type, [])) === '[1, (2 | undefined)?]';
}
// We want: a readonly tuple behind an alias to keep its prefix, because the
// reference carries the flag only on its target.
function testReadonlyThroughAlias() {
  const src = `type Pair = readonly [x: string];
  declare const pair: Pair;`;
  const {ts, checker, type} = variableType(src, 'pair');
  return joined(tupleTokens(ts, checker, type, [])) === 'readonly [x: string]';
}
export const tests = [
  testLabeledOptionalRestTuple,
  testUnnamedOptionalUnionElement,
  testReadonlyThroughAlias,
];
