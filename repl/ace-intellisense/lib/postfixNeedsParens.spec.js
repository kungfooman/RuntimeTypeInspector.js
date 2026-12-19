import {postfixNeedsParens} from './postfixNeedsParens.js';
import {specProgram} from '../spec-program.js';
/**
 * Reads the declared type of one alias from a strict program.
 * @param {string} src - The demo source.
 * @param {string} name - The alias name.
 * @returns {object} The compiler API and the alias type.
 */
function aliasType(src, name) {
  const {ts, checker, sourceFile} = specProgram(src);
  const aliases = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = aliases.find((candidate) => candidate.name === name);
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  return {ts, type};
}
// We want: unions and intersections grouped, because the postfix binds
// tighter than both operators.
function testOperatorsNeedParens() {
  const src = `type Either = string | number;
  type Both = {a: 1} & {b: 2};`;
  const either = aliasType(src, 'Either');
  const both = aliasType(src, 'Both');
  return postfixNeedsParens(either.ts, either.type) && postfixNeedsParens(both.ts, both.type);
}
// We want: a function shape grouped, because `() => void[]` reads as a
// function returning an array.
function testFunctionNeedsParens() {
  const src = 'type Handler = () => void;';
  const {ts, type} = aliasType(src, 'Handler');
  return postfixNeedsParens(ts, type);
}
// We want: boolean and single words left bare, because `boolean` is one
// word although the checker holds it as `false | true`.
function testBooleanAndWordsStayBare() {
  const src = `type Flag = boolean;
  type Word = string;`;
  const flag = aliasType(src, 'Flag');
  const word = aliasType(src, 'Word');
  return postfixNeedsParens(flag.ts, flag.type) === false && postfixNeedsParens(word.ts, word.type) === false;
}
export const tests = [
  testOperatorsNeedParens,
  testFunctionNeedsParens,
  testBooleanAndWordsStayBare,
];
