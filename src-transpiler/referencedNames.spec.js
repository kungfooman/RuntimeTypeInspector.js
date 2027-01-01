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
// Every scope can hide a name: blocks, loops, `catch`, enums and namespaces.
function testEveryScope() {
  return [
    '{ let Node = 1; Node; }',
    '{ function Node() {} Node; }',
    'for (let Node = 1; Node;) {}',
    'for (const Node of []) { Node; }',
    'try {} catch (Node) { Node; }',
    'x = function Node() { Node; };',
    'x = class Node { a = Node; };',
    'enum E { Node, B = Node }',
    'namespace N { const Node = 1; Node; }',
  ].every((code) => !referencedNames(programOf(statementsOf(code))).values.has('Node'));
}
// The same places still use a name that they do not declare.
function testValuesInEveryPlace() {
  return [
    '{ let a = Node; }',
    'for (let a = Node; ;) {}',
    'for (const a of Node) {}',
    'a = Node;',
    'a = () => Node;',
    'enum E { A = Node.a }',
    'namespace N { Node; }',
    'class A { constructor(private a = Node) {} }',
    'class A { [Node] = 1; }',
    'Node!;',
    'Node satisfies A;',
    'Node<string>;',
    '<A>Node;',
    'import {Node} from "./a"; export {Node};',
    'export = Node;',
  ].every((code) => referencedNames(programOf(statementsOf(code))).values.has('Node'));
}
// An element in JSX is a use of the component.
function testJsx() {
  const {program} = parse('<Node />;', {
    plugins: ['jsx'],
  });
  return referencedNames(program).values.has('Node');
}
// Exported types and the exports of another file are no value uses.
function testExports() {
  const {values, types} = referencedNames(programOf(statementsOf(`
    import {A} from './a';
    export type {A};
    export {B} from './b';
    declare const c: typeof C;
  `)));
  return types.has('A') && !['A', 'B', 'C'].some((name) => values.has(name));
}
// Property names and labels look like identifiers but refer to nothing.
function testKeys() {
  const body = statementsOf(`
    Node: for (;;) { a.Node; a?.Node; if (b) { break Node; } continue Node; }
    ({Node: 1, Node() {}});
    class A { Node = 1; Node() {} }
    let a;
    export {a as Node};
    function f() { new.target; }
    a[Used];
  `);
  const {values} = referencedNames(programOf(body));
  return !values.has('Node') && !values.has('target') && values.has('Used');
}
// A shorthand property is a key and a value at once.
function testShorthand() {
  return referencedNames(programOf(statementsOf('({Node});'))).values.has('Node');
}
export const tests = [
  testTypeAndValue,
  testShadowed,
  testEveryScope,
  testValuesInEveryPlace,
  testExports,
  testJsx,
  testKeys,
  testShorthand,
];
