import {parse      } from '@babel/parser';
import {enumEntries} from './enumEntries.js';
/**
 * @param {string} code - TypeScript source.
 * @returns {Record<string, any>[]} The statements.
 */
function statementsOf(code) {
  return parse(code, {
    sourceType: 'module',
    plugins: ['typescript'],
  }).program.body;
}
// Members without a value count on from the previous number.
function testCounting() {
  const [node] = statementsOf('enum E { A, B = 5, C, D = A | C, F }');
  return enumEntries(node, new Map()).map(({value}) => value).join() === '0,5,6,6,7';
}
// Only members of the same enum are known, also as `E['A']`.
function testReferences() {
  const [node] = statementsOf('enum E { A = 1, B = E["A"] | 2, C = Other.A, D = Other }');
  return enumEntries(node, new Map()).map(({value}) => value).join() === '1,3,,';
}
// A second declaration can use the members of the first.
function testMerged() {
  const [first, second] = statementsOf('enum E { A = 4 } enum E { B = E.A << 1 }');
  const known = new Map();
  enumEntries(first, known);
  return enumEntries(second, known)[0].value === 8;
}
// A computed member keeps its source, since its value is only known at runtime.
function testComputed() {
  const [node] = statementsOf('enum E { A = f() }');
  const [{value, initializer}] = enumEntries(node, new Map());
  return value === undefined && initializer.type === 'CallExpression';
}
export const tests = [
  testCounting,
  testMerged,
  testReferences,
  testComputed,
];
