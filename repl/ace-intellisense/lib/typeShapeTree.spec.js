import {typeShapeTree} from './typeShapeTree.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {specProgram, specService} from '../spec-program.js';
// We want: an aliased union to offer only its members, because an alias row
// would point at the current type and loop the trail forever.
function testUnionOffersMembersWithoutAliasRow() {
  const src = `type x = 1 | 2;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('x =');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'aliasName', text: 'x'}]);
  const rows = typeShapeTree(ts, hovered, checker);
  return rows.length === 2 && rows[0].label === '1' && rows[1].label === '2' && rows.every(row => row.kind === 'member');
}
// We want: an object to offer one row per property, because each member is
// a way deeper and the row must carry its symbol and type along.
function testObjectOffersPropertyRows() {
  const src = `type MyObject = { prop: number };\nconst testObj: MyObject = { prop: 42 };`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('testObj');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  const row = rows[0];
  return rows.length === 1 && row.label === 'prop: number' && row.kind === 'property' && row.symbol !== undefined && row.symbol.name === 'prop' && row.type !== undefined && checker.typeToString(row.type) === 'number';
}
// We want: a missing type to offer nothing, because the sidebar must show
// its empty state instead of inventing rows.
function testUndefinedOffersNothing() {
  const {ts, checker} = specService(`const answer = 42;`);
  return typeShapeTree(ts, undefined, checker).length === 0;
}
// We want: never to offer nothing, because no value can ever inhabit it and
// there is nowhere to dig.
function testNeverOffersNothing() {
  const src = `declare const nothing: never;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('nothing');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  return typeShapeTree(ts, hovered, checker).length === 0;
}
// We want: a primitive to offer its apparent members, because hovering 42
// still answers toString and the tree must stay honest about it. The real
// lib program is needed here, because apparent members live in the library.
function testPrimitiveOffersApparentMembers() {
  const src = `const answer = 42;`;
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf('answer');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  return rows.length > 0 && rows.every(row => row.kind === 'property' && row.type !== undefined);
}
// We want: a tuple to offer one indexed row per element, because the
// indices come from the target and the array method flood must not bury them.
function testTupleOffersIndexedElements() {
  const src = `const pair: [string, number] = ["a", 1];`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('pair');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  return rows.length === 2 && rows[0].label === '0: string' && rows[1].label === '1: number' && rows.every(row => row.kind === 'element');
}
// We want: an array to offer its tracked input before its element, because
// number[] is Array<number> and naming T is what makes the case specific.
// The real lib program is needed here, because Array itself lives there.
function testArrayOffersSingleElementRow() {
  const src = `const list: number[] = [1, 2];`;
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf('list');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  return rows.length === 2 && rows[0].label === 'T = number' && rows[0].kind === 'typeparam' && rows[1].label === 'element: number' && rows[1].kind === 'element';
}
// We want: a Pick value to offer its tracked inputs first, because T = Todo
// and K = "title" | "completed" are what make the specific case interesting.
// The real lib program is needed here, because Pick itself lives there.
function testPickOffersTrackedInputsFirst() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf('todo: TodoPreview');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  const bound = rows.filter(row => row.kind === 'typeparam');
  const shaped = rows.filter(row => row.kind === 'property');
  return bound.length === 2 && bound[0].label === 'T = Todo' && bound[1].label === 'K = "completed" | "title" (extends keyof T)' && shaped.length === 2 && shaped[0].label === 'title: string' && shaped[1].label === 'completed: false | true';
}
// We want: a generic class value to offer its tracked input, because
// Box<string> names T = string before the value property. The real lib
// program is needed here, for parity with the Pick case above.
function testGenericClassOffersTrackedInput() {
  const src = `class Box<T> { value!: T; }\nconst b: Box<string> = new Box<string>();`;
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf('b: Box');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  const bound = rows.filter(row => row.kind === 'typeparam');
  const shaped = rows.filter(row => row.kind === 'property');
  return bound.length === 1 && bound[0].label === 'T = string' && shaped.length === 1 && shaped[0].label === 'value: string';
}
// We want: a bare parameter alias to offer no binding, because type Id<T>
// = T carries no reference with inputs, so there is nothing concrete to track.
function testAbstractInputOffersNoBinding() {
  const src = `type Id<T> = T;\nconst v: Id<string> = "s";`;
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf('v: Id');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  const bound = rows.filter(row => row.kind === 'typeparam');
  return bound.length === 0;
}
// We want: an intersection to offer one row per member, because each side
// of the & stays separately diggable.
function testIntersectionOffersMemberRows() {
  const src = `const both: { a: 1 } & { b: 2 } = { a: 1, b: 2 };`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('both');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  return rows.length === 2 && rows.every(row => row.kind === 'member' && row.type !== undefined);
}
const tests = [
  testUnionOffersMembersWithoutAliasRow,
  testObjectOffersPropertyRows,
  testUndefinedOffersNothing,
  testNeverOffersNothing,
  testPrimitiveOffersApparentMembers,
  testTupleOffersIndexedElements,
  testArrayOffersSingleElementRow,
  testPickOffersTrackedInputsFirst,
  testGenericClassOffersTrackedInput,
  testAbstractInputOffersNoBinding,
  testIntersectionOffersMemberRows,
];
export {tests};
