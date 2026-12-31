import {parse           } from '@babel/parser';
import {collectOverloads} from './collectOverloads.js';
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
// Both signatures reach the implementation, also through `export`.
function testFunction() {
  const code = 'export function f(a: 1): 1; export function f(a: 2): 2; export function f(a) {}';
  const body = statementsOf(code);
  collectOverloads(body);
  return body[2].declaration.overloads.length === 2;
}
// An ambient function has no implementation, so the next function gets nothing.
function testAmbient() {
  const body = statementsOf('declare function f(): 1; function g() {}');
  collectOverloads(body);
  return body[1].overloads === undefined;
}
// The documentation usually sits on the first signature.
function testComments() {
  const body = statementsOf('/** Doc. */ function f(): 1; function f() {}');
  collectOverloads(body);
  return body[1].leadingComments[0].value === '* Doc. ';
}
export const tests = [
  testFunction,
  testAmbient,
  testComments,
];
