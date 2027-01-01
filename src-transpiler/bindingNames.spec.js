import {parse       } from '@babel/parser';
import {bindingNames} from './bindingNames.js';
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
// Every kind of pattern contributes its names, and holes contribute nothing.
function testNestedPattern() {
  const [{declarations}] = statementsOf('const {a, b: [c, , ...d], e = 1, ...f} = x;');
  return bindingNames(declarations[0].id).join() === 'a,c,d,e,f';
}
// A `catch` without a parameter has no pattern at all.
function testMissingPattern() {
  return bindingNames(null).length === 0;
}
// Statements declare names as well, also behind an `export`.
function testStatements() {
  const body = statementsOf(`
    export let a, {b} = x;
    export default function c() {}
    enum d {}
    namespace e.f {}
    f(g);
    export {c as h};
  `);
  return body.flatMap(bindingNames).join() === 'a,b,c,d,e';
}
export const tests = [
  testStatements,
  testNestedPattern,
  testMissingPattern,
];
