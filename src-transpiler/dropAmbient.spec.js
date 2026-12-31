import {parse      } from '@babel/parser';
import {dropAmbient} from './dropAmbient.js';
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
// Overload signatures go, but types stay because they become typedefs.
function testStatements() {
  const body = statementsOf('function f(): 1; function f() {} type A = 1; declare let b: 1;');
  const actual = dropAmbient(body).map(({type}) => type).join();
  return actual === 'FunctionDeclaration,TSTypeAliasDeclaration';
}
// A `declare` field must not become a field that resets the value to undefined.
function testClassMembers() {
  const [{body}] = statementsOf('class A { declare a: 1; [k: string]: 1; b: 1; m() {} }');
  return dropAmbient(body.body).length === 2;
}
export const tests = [
  testStatements,
  testClassMembers,
];
