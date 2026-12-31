import {parse                } from '@babel/parser';
import {qualifyNamespaceTypes} from './qualifyNamespaceTypes.js';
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
// Inner namespaces carry the names of the outer ones.
function testNested() {
  const [node] = statementsOf('namespace A { export namespace B { export type C = 1; } }');
  qualifyNamespaceTypes(node);
  const [{declaration}] = node.body.body;
  return declaration.body.body[0].declaration.typedefName === 'A.B.C';
}
// References follow the new name, but a type parameter of that name wins.
function testReferences() {
  const code = 'namespace A { type B = 1; type C = B; type D<B> = B; }';
  const [node] = statementsOf(code);
  qualifyNamespaceTypes(node);
  const [, plain, generic] = node.body.body;
  return (
    plain.typeAnnotation.typeName.name === 'A.B' &&
    generic.typeAnnotation.typeName.name === 'B'
  );
}
export const tests = [
  testNested,
  testReferences,
];
