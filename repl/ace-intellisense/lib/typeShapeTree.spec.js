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
// We want: an array to offer a single element row, because its dozens of
// methods would drown the one type worth digging into. The real lib program
// is needed here, because the array shape itself lives in the library.
function testArrayOffersSingleElementRow() {
  const src = `const list: number[] = [1, 2];`;
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf('list');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  return rows.length === 1 && rows[0].label === 'element: number' && rows[0].kind === 'element';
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
  testIntersectionOffersMemberRows,
];
export {tests};
