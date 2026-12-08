import {headerTokens} from './headerTokens.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {expandedTypeString} from './expandedTypeString.js';
import {specProgram, specService} from '../spec-program.js';
function tokensFor(src, marker, root) {
  const {ts, checker, sourceFile} = specService(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf(marker), [{kind: 'text', text: ''}]);
  const tokens = hovered === undefined ? [] : headerTokens(ts, checker, hovered, root);
  return {ts, checker, hovered, tokens, joined: tokens.map((token) => token.text).join('')};
}
function renderedFor(src, marker) {
  const {ts, checker, tokens} = tokensFor(src, marker);
  return {ts, checker, joined: tokens.map((token) => token.text).join('')};
}
// We want: a mapped header to link every name, because clicking title must
// dig the property and clicking string must dig the shape. The real lib
// program is needed here, because Pick itself lives there.
function testObjectHeaderLinksEveryName() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf('todo: TodoPreview'), [{kind: 'text', text: ''}]);
  const tokens = hovered === undefined ? [] : headerTokens(ts, checker, hovered);
  const joined = tokens.map((token) => token.text).join('');
  const plain = hovered === undefined ? false : joined === expandedTypeString(ts, hovered, checker, false, 0);
  const title = tokens.find((token) => token.text === 'title');
  const shape = tokens.find((token) => token.text === 'string');
  return plain && title !== undefined && title.link === 'property' && title.symbol !== undefined && title.symbol.name === 'title' && shape !== undefined && shape.link === 'type' && shape.type !== undefined && checker.typeToString(shape.type) === 'string';
}
// We want: a named type to stay one linked token, because Todo already fits
// the header and its members live in the rows below.
function testNamedTypeStaysOneToken() {
  const src = `interface Todo { title: string; }\nconst todo: Todo = { title: "a" };`;
  const {tokens, joined} = tokensFor(src, 'todo: Todo');
  return joined === 'Todo' && tokens.length === 1 && tokens[0].link === 'type' && tokens[0].symbol !== undefined && tokens[0].symbol.name === 'Todo';
}
// We want: a union header to match the flat renderer, because tokenizing
// must never reword what the rows already show.
function testUnionHeaderMatchesFlatRenderer() {
  const src = `type x = 1 | 2;\nconst v: x = 1;`;
  const {joined} = renderedFor(src, 'v: x');
  return joined === '1 | 2';
}
// We want: a boolean to stay one linked token, because false and true are
// storage while boolean is the shape.
function testBooleanHeaderStaysOneToken() {
  const src = `const flag: boolean = true;`;
  const {tokens, joined} = tokensFor(src, 'flag: boolean');
  return joined === 'boolean' && tokens.length === 1 && tokens[0].link === 'type';
}
// We want: a function to stay one linked token, because its parameters live
// in rows and the header only names the signature.
function testFunctionHeaderStaysOneToken() {
  const src = `type F = () => string;\nconst f: F = () => "hi";`;
  const {tokens, joined} = tokensFor(src, 'f: F');
  return joined === '() => string' && tokens.length === 1 && tokens[0].link === 'type' && tokens[0].type !== undefined;
}
// We want: a nested header to match the flat renderer, because parity keeps
// the token line a strict subset of the old text.
function testNestedHeaderMatchesFlatRenderer() {
  const src = `const o: { inner: { x: number; }; tag: string } = { inner: { x: 1 }, tag: "a" };`;
  const {ts, checker, hovered, joined} = tokensFor(src, 'o: { inner');
  const plain = hovered === undefined ? false : joined === expandedTypeString(ts, hovered, checker, false, 0);
  return plain && joined === '{ inner: { x: number; }; tag: string; }';
}
// We want: a primitive to stay one linked token, because apparent members
// like the String methods exist but the header must keep the name. The real
// lib program is needed here, because the flood only appears with lib members.
function testPrimitiveHeaderStaysOneToken() {
  const src = `const greeting: string = "hi";`;
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf('greeting'), [{kind: 'text', text: ''}]);
  const tokens = hovered === undefined ? [] : headerTokens(ts, checker, hovered);
  return tokens.length === 1 && tokens[0].text === 'string' && tokens[0].link === 'type';
}
// We want: the viewed interface to expand into its members, because a
// single Todo token points at the screen itself and the guard renders it
// dead, while member tokens all lead somewhere.
function testRootNamedTypeExpandsMembers() {
  const src = `interface Todo { title: string; completed: boolean; }\nconst todo: Todo = { title: "Clean room", completed: false };`;
  const {tokens, joined} = tokensFor(src, 'todo: Todo', true);
  const title = tokens.find((token) => token.text === 'title');
  const shape = tokens.find((token) => token.text === 'string');
  return joined === '{\n  title: string;\n  completed: boolean;\n}' && title !== undefined && title.link === 'property' && title.symbol !== undefined && shape !== undefined && shape.link === 'type';
}
// We want: a nested named type to stay one token, because expanding every
// level would flood the line and recursion would never end.
function testNestedNamedTypeStaysSingle() {
  const src = `interface User { name: string; }\ninterface Order { user: User; }\nconst order: Order = { user: { name: "ann" } };`;
  const {tokens, joined} = tokensFor(src, 'order: Order');
  return joined === 'Order' && tokens.length === 1 && tokens[0].link === 'type';
}
// We want: a recursive interface to expand exactly once, because the nested
// self reference must stay a single token instead of recursing forever.
function testRootRecursiveTypeStaysFinite() {
  const src = `interface A { self: A; }\ndeclare const a: A;`;
  const {tokens, joined} = tokensFor(src, 'a: A', true);
  const self = tokens.find((token) => token.text === 'self');
  const nested = tokens.find((token) => token.text === 'A');
  return joined === '{\n  self: A;\n}' && self !== undefined && self.link === 'property' && nested !== undefined && nested.link === 'type';
}
// We want: a nested object to stay inline inside the multiline root,
// because only the viewed level earns vertical space.
function testRootNestedObjectStaysInline() {
  const src = `const o: { inner: { x: number; }; tag: string } = { inner: { x: 1 }, tag: "a" };`;
  const {joined} = tokensFor(src, 'o: { inner', true);
  return joined === '{\n  inner: { x: number; };\n  tag: string;\n}';
}
const tests = [
  testObjectHeaderLinksEveryName,
  testRootNamedTypeExpandsMembers,
  testNestedNamedTypeStaysSingle,
  testRootRecursiveTypeStaysFinite,
  testRootNestedObjectStaysInline,
  testNamedTypeStaysOneToken,
  testUnionHeaderMatchesFlatRenderer,
  testBooleanHeaderStaysOneToken,
  testFunctionHeaderStaysOneToken,
  testNestedHeaderMatchesFlatRenderer,
  testPrimitiveHeaderStaysOneToken,
];
export {tests};
