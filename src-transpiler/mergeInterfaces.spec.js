import {parse          } from '@babel/parser';
import {mergeInterfaces} from './mergeInterfaces.js';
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
// Members and parents of both declarations end up in the first.
function testMerge() {
  const code = 'interface A extends B { a: 1 } export interface A extends C { b: 2 }';
  const [merged, ...rest] = mergeInterfaces(statementsOf(code));
  return rest.length === 0 && merged.body.body.length === 2 && merged.extends.length === 2;
}
// Different names and other statements are left alone.
function testOthers() {
  return mergeInterfaces(statementsOf('interface A {} interface B {} let c;')).length === 3;
}
export const tests = [
  testMerge,
  testOthers,
];
