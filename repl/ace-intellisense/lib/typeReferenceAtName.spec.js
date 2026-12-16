import {typeReferenceAtName} from './typeReferenceAtName.js';
import {specService} from '../spec-program.js';
// We want: the type name to resolve its reference, because clicking Pick in
// Pick<Todo, "title" | "completed"> is the way into the instantiation.
function testTypeNameResolvesReference() {
  const src = `interface Todo { title: string; }\ntype TodoPreview = Pick<Todo, "title">;\nconst todo: TodoPreview = { title: "a" };`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('Pick<Todo');
  const reference = typeReferenceAtName(ts, sourceFile, offset);
  return reference !== undefined && ts.isTypeReferenceNode(reference) && reference.getText() === 'Pick<Todo, "title">';
}
// We want: an argument to resolve nothing, because clicking "title" must
// keep the plain type dig of the literal instead of opening the Pick inputs.
function testArgumentResolvesNothing() {
  const src = `interface Todo { title: string; }\ntype TodoPreview = Pick<Todo, "title">;`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('"title">');
  return typeReferenceAtName(ts, sourceFile, offset) === undefined;
}
// We want: a nested name to resolve the inner reference, because clicking
// Todo inside the arguments digs Todo, not the outer Pick.
function testNestedNameResolvesInnerReference() {
  const src = `interface Todo { title: string; }\ntype TodoPreview = Pick<Todo, "title">;`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('Todo, "title"');
  const reference = typeReferenceAtName(ts, sourceFile, offset);
  return reference !== undefined && reference.getText() === 'Todo';
}
// We want: plain code to resolve nothing, because a dig outside any type
// reference must fall through to the type path instead of stalling.
function testOutsideReferenceResolvesNothing() {
  const src = `const answer = 42;`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('answer');
  return typeReferenceAtName(ts, sourceFile, offset) === undefined;
}
// We want: a JSDoc reference name to resolve too, because clicking Box in
// a typedef must open the instantiation with its inputs tracked.
function testJsdocReferenceNameResolves() {
  const src = `/** @template T\n * @typedef {T} Box */\n/** @typedef {Box<6>} X */\nconst keep = 1;`;
  const {ts, sourceFile} = specService(src, 'example.js');
  const offset = src.indexOf('Box<6>');
  const reference = typeReferenceAtName(ts, sourceFile, offset);
  return reference !== undefined && ts.isTypeReferenceNode(reference) && reference.getText() === 'Box<6>';
}
const tests = [
  testTypeNameResolvesReference,
  testArgumentResolvesNothing,
  testNestedNameResolvesInnerReference,
  testOutsideReferenceResolvesNothing,
  testJsdocReferenceNameResolves,
];
export {tests};
