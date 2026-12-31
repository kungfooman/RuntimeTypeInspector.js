import {parse         } from '@babel/parser';
import {addTypeChecks } from './addTypeChecks.js';
import {expandType    } from './expandType.js';
import {exportOf      } from './exportOf.js';
import {JSDocAnnotator} from './JSDocAnnotator.js';
import {parserOptions } from './parserOptions.js';
/**
 * @param {string} code - The code.
 * @returns {string[]} The functions with a check, as `name/parameter`.
 */
function checkedIn(code) {
  const output = addTypeChecks(code, {
    expandType,
    filename: 'file.js',
  });
  const calls = output.matchAll(/inspectType\(.*'(\w+)', '(\w+)'\)/g);
  return [...calls].map(([, name, parameter]) => `${name}/${parameter}`);
}
// Only the direct parent counts.
function testDirectParent() {
  const [parent] = parse('export function f() { function g() {} }', parserOptions).program.body;
  const outer = parent.declaration;
  const [inner] = outer.body.body;
  const parents = [parent, outer, inner];
  return exportOf(outer, parents) === parent && exportOf(inner, parents) === undefined;
}
// A documented default export is checked like a named one.
function testDefaultExport() {
  const doc = '/** @param {number} a */\n';
  const plain = checkedIn(`${doc}export default function f(a) {}`);
  const later = checkedIn(`${doc}export default async function f(a) {}`);
  return plain.join() === 'f/a' && later.join() === 'f/a';
}
// `tsc` infers `any` for the parameter of the inner function.
function testInnerFunction() {
  const doc = '/** @param {number} a */\n';
  const named = checkedIn(`${doc}export function f(a) { function g(a) {} }`);
  const normal = checkedIn(`${doc}export default function f(a) { function g(a) {} }`);
  return named.join() === 'f/a' && normal.join() === 'f/a';
}
// The arrow function has the comment, and the function inside of it has none.
function testInsideArrow() {
  const code = '/** @param {number} a */\nexport const f = (a) => { function g(a) {} };';
  return checkedIn(code).join() === 'f/a';
}
// The annotated syntax tree has to follow the same rules as the checks.
function testAnnotator() {
  const doc = '/** @param {number} a */\n';
  const ast = parse(`${doc}export default function f(a) { function g(a) {} }`, parserOptions);
  new JSDocAnnotator().annotate(ast);
  const outer = ast.program.body[0].declaration;
  const [inner] = outer.body.body;
  return (
    Object.keys(outer.paramTypes ?? {}).join() === 'a' &&
    Object.keys(inner.paramTypes ?? {}).length === 0
  );
}
export const tests = [
  testAnnotator,
  testDirectParent,
  testDefaultExport,
  testInnerFunction,
  testInsideArrow,
];
