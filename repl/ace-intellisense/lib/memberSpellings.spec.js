import {memberSpellings} from './memberSpellings.js';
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
// We want: a literal object's modifiers read from TypeScript's own member
// nodes, because `?`, readonly and the method form all live there.
function testLiteralObjectModifiers() {
  const src = `type Lit = {a?: number, readonly b: string, m(): void};
  declare const lit: Lit;`;
  const {ts, checker, type} = variableType(src, 'lit');
  const spellings = memberSpellings(ts, checker, type);
  const actual = JSON.stringify([...spellings]);
  const expected = JSON.stringify([
    ['a', {readonly: false, optional: true, method: false}],
    ['b', {readonly: true, optional: false, method: false}],
    ['m', {readonly: false, optional: false, method: true}],
  ]);
  return actual === expected;
}
// We want: a mapped type's readonly to show although no declaration says
// it, because only the checker's own type node knows Readonly<T> made every
// member readonly.
function testMappedReadonlyComesFromTheChecker() {
  const src = `interface Todo {
    title: string;
  }
  declare const ro: Readonly<Todo>;`;
  const {ts, checker, type} = variableType(src, 'ro');
  const title = memberSpellings(ts, checker, type).get('title');
  return title !== undefined && title.readonly === true;
}
// We want: an interface to answer from its member declarations, because the
// checker hands back a plain reference for a named type.
function testInterfaceFallsBackToDeclarations() {
  const src = `interface Todo {
    readonly id: number;
    done?: boolean;
    run(): void;
  }
  declare const todo: Todo;`;
  const {ts, checker, type} = variableType(src, 'todo');
  const spellings = memberSpellings(ts, checker, type);
  const id = spellings.get('id');
  const done = spellings.get('done');
  const run = spellings.get('run');
  return (
    id !== undefined && id.readonly === true &&
    done !== undefined && done.optional === true &&
    run !== undefined && run.method === true
  );
}
export const tests = [
  testLiteralObjectModifiers,
  testMappedReadonlyComesFromTheChecker,
  testInterfaceFallsBackToDeclarations,
];
