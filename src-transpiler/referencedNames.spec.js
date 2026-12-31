import {parse          } from '@babel/parser';
import {referencedNames} from './referencedNames.js';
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
/**
 * @param {Record<string, any>[]} body - The statements.
 * @returns {Record<string, any>} A program node.
 */
function programOf(body) {
  return {
    type: 'Program',
    body,
    directives: [],
  };
}
// The two uses of a name are told apart, even within one declaration.
function testTypeAndValue() {
  const body = statementsOf('let c: A = B as C; class D extends E<F> implements G {}');
  const {values, types} = referencedNames(programOf(body));
  return (
    ['B', 'E'].every((name) => values.has(name) && !types.has(name)) &&
    ['A', 'C', 'F', 'G'].every((name) => types.has(name) && !values.has(name))
  );
}
// A parameter of the same name hides the import, so it is no value use.
function testShadowed() {
  const body = statementsOf('function f(Node) { return Node; }');
  return !referencedNames(programOf(body)).values.has('Node');
}
// Property names and labels look like identifiers but refer to nothing.
function testKeys() {
  const body = statementsOf('Node: a.Node; ({Node: 1}); a[Used];');
  const {values} = referencedNames(programOf(body));
  return !values.has('Node') && values.has('Used');
}
// A shorthand property is a key and a value at once.
function testShorthand() {
  return referencedNames(programOf(statementsOf('({Node});'))).values.has('Node');
}
export const tests = [
  testTypeAndValue,
  testShadowed,
  testKeys,
  testShorthand,
];
