import {parse              } from '@babel/parser';
import {isTypeOnlyStatement} from './isTypeOnlyStatement.js';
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
// Types and ambient declarations vanish at runtime, exported or not.
function testTypes() {
  const code = 'interface A {} export type B = 1; declare let c: 1; function d(): 1;';
  return statementsOf(code).every(isTypeOnlyStatement);
}
// A namespace only exists at runtime when something in it does.
function testNamespaceOfTypes() {
  const [types, mixed] = statementsOf('namespace A.B { type C = 1; } namespace D { let e; }');
  return isTypeOnlyStatement(types) && !isTypeOnlyStatement(mixed);
}
// `export {a}` has no declaration, and it does export a value.
function testExportList() {
  const [, list] = statementsOf('let a; export {a};');
  return !isTypeOnlyStatement(list);
}
export const tests = [
  testTypes,
  testNamespaceOfTypes,
  testExportList,
];
