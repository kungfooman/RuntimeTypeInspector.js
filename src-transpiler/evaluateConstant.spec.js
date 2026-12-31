import {parse           } from '@babel/parser';
import {evaluateConstant} from './evaluateConstant.js';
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
// Flags combine shifts, negation and earlier members.
function testOperators() {
  const [{expression}] = statementsOf('(1 << 3 | A) & ~1;');
  return evaluateConstant(expression, () => 5) === 12;
}
// String members may be built from others.
function testText() {
  const [{expression}] = statementsOf('"a" + B + `c`;');
  return evaluateConstant(expression, () => 'b') === 'abc';
}
// Anything that runs code has no constant value.
function testUnknown() {
  const [{expression}] = statementsOf('1 + f();');
  return evaluateConstant(expression, () => undefined) === undefined;
}
export const tests = [
  testOperators,
  testText,
  testUnknown,
];
