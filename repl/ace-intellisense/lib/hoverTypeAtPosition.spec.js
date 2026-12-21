import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {specProgram, specService} from '../spec-program.js';
// We want: an alias name hover to resolve to the declared type, because
// the expansion must show what the alias hides, not echo the alias.
function testAliasNameResolvesToTarget() {
  const src = `type x = 1 | 2;
  type y = x | 3;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('y =');
  const type = hoverTypeAtPosition(ts, sourceFile, checker, offset);
  return type !== undefined && checker.typeToString(type) === 'y';
}
// We want: a variable annotated with an alias of a generic instance to
// resolve to the instance, because the quick info names the generic lib
// alias Partial and resolving that name gave the abstract Partial<T>.
function testAliasInstanceVariableKeepsArguments() {
  const src = `interface Todo {
    title: string;
  }
  type PartialTodo = Partial<Todo>;
  const partial: PartialTodo = {};`;
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf('partial:');
  const type = hoverTypeAtPosition(ts, sourceFile, checker, offset);
  const flags = ts.TypeFormatFlags.InTypeAlias;
  return type !== undefined && checker.typeToString(type, undefined, flags) === '{ title?: string | undefined; }';
}
// We want: a JSDoc typedef name to resolve to its declared type too,
// because the checker treats the typedef name as a type declaration name.
function testTypedefNameResolvesToTarget() {
  const src = `/**
   * @template Value
   * @typedef {[Value, Value]} Double
   */`;
  const {ts, checker, sourceFile} = specProgram(src, 'example.js');
  const offset = src.indexOf('Double');
  const type = hoverTypeAtPosition(ts, sourceFile, checker, offset);
  const flags = ts.TypeFormatFlags.InTypeAlias;
  return type !== undefined && checker.typeToString(type, undefined, flags) === '[Value, Value]';
}
// We want: a plain identifier hover to use the node type, because most
// positions resolve from the token itself.
function testPlainPositionUsesNodeType() {
  const src = `const answer = 42;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('answer');
  const type = hoverTypeAtPosition(ts, sourceFile, checker, offset);
  return type !== undefined && checker.typeToString(type) === '42';
}
// We want: an offset past the end to resolve to nothing, because whitespace
// carries no type and must not reuse a neighbor token.
function testPastEndResolvesToUndefined() {
  const src = `const answer = 42;`;
  const {ts, checker, sourceFile} = specService(src);
  const type = hoverTypeAtPosition(ts, sourceFile, checker, 999);
  return type === undefined;
}
const tests = [
  testAliasNameResolvesToTarget,
  testAliasInstanceVariableKeepsArguments,
  testTypedefNameResolvesToTarget,
  testPlainPositionUsesNodeType,
  testPastEndResolvesToUndefined,
];
export {tests};
