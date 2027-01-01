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
// Every operator that TypeScript evaluates in an enum.
function testEveryOperator() {
  const results = {
    '6 ^ 3': 5,
    '-8 >> 1': -4,
    '-1 >>> 28': 15,
    '7 - 9': -2,
    '3 * 4': 12,
    '1 / 4': 0.25,
    '7 % 4': 3,
    '2 ** 5': 32,
    '+A': 5,
  };
  return Object.entries(results).every(([code, result]) => (
    evaluateConstant(statementsOf(code)[0].expression, () => 5) === result
  ));
}
// A template may contain members.
function testTemplate() {
  const [{expression}] = statementsOf(`\`a\${A.B}c\`;`);
  return evaluateConstant(expression, () => 'b') === 'abc';
}
// One unknown part makes the whole value unknown, wherever it is.
function testUnknownPart() {
  return ['-f()', 'f() | 1', `\`a\${f()}\``, '!1', '1 < 2'].every((code) => (
    evaluateConstant(statementsOf(code)[0].expression, () => undefined) === undefined
  ));
}
export const tests = [
  testEveryOperator,
  testUnknownPart,
  testTemplate,
  testOperators,
  testText,
  testUnknown,
];
