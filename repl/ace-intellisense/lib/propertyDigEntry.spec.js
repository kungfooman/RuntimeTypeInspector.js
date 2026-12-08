import {propertyDigEntry} from './propertyDigEntry.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {typeShapeTree} from './typeShapeTree.js';
import {specProgram} from '../spec-program.js';
function propertyRowFor(src, marker, name) {
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf(marker), [{kind: 'text', text: ''}]);
  const rows = hovered === undefined ? [] : typeShapeTree(ts, hovered, checker);
  const row = rows.find((candidate) => candidate.kind === 'property' && candidate.symbol !== undefined && candidate.symbol.name === name);
  return {ts, checker, row};
}
// We want: a property click to keep the property in view, because jumping
// straight to the value type drowns title in the String methods. The real
// lib program is needed here, because the flood only appears with lib members.
function testPropertyEntryKeepsNamePlusType() {
  const src = `interface Todo { title: string; completed: boolean; }\nconst todo: Todo = { title: "Clean room", completed: false };`;
  const {ts, checker, row} = propertyRowFor(src, 'todo: Todo', 'title');
  if (row === undefined) {
    return false;
  }
  const entry = propertyDigEntry(ts, checker, row);
  if (entry === undefined) {
    return false;
  }
  const isString = checker.typeToString(entry.type) === 'string';
  const spelled = entry.tokens.map((token) => token.text).join('');
  return entry.label === 'title: string' && spelled === 'title: string' && entry.symbol === row.symbol && isString;
}
// We want: the value type in the header to stay clickable, because title is
// plain text while string must dig the shape like every other type token.
function testPropertyHeaderLinksValueType() {
  const src = `interface Todo { title: string; }\nconst todo: Todo = { title: "Clean room" };`;
  const {ts, checker, row} = propertyRowFor(src, 'todo: Todo', 'title');
  if (row === undefined) {
    return false;
  }
  const entry = propertyDigEntry(ts, checker, row);
  if (entry === undefined) {
    return false;
  }
  const name = entry.tokens[0];
  const shape = entry.tokens.find((token) => token.text === 'string');
  return name.link === undefined && shape !== undefined && shape.link === 'type' && shape.type !== undefined && checker.typeToString(shape.type) === 'string';
}
// We want: the property view to offer exactly one way deeper, because the
// value type is a second click away instead of the first screen.
function testPropertyEntryOffersOneTypeRow() {
  const src = `interface Todo { title: string; }\nconst todo: Todo = { title: "Clean room" };`;
  const {ts, checker, row} = propertyRowFor(src, 'todo: Todo', 'title');
  if (row === undefined) {
    return false;
  }
  const entry = propertyDigEntry(ts, checker, row);
  if (entry === undefined) {
    return false;
  }
  const single = entry.rows;
  return single.length === 1 && single[0].kind === 'type' && single[0].label === 'string' && single[0].type === entry.type;
}
// We want: the String methods to live behind the type row, because the
// property view must not show what only the deeper dig owns.
function testPropertyTypeRowReachesStringMembers() {
  const src = `interface Todo { title: string; }\nconst todo: Todo = { title: "Clean room" };`;
  const {ts, checker, row} = propertyRowFor(src, 'todo: Todo', 'title');
  const entry = row === undefined ? undefined : propertyDigEntry(ts, checker, row);
  const deeper = entry === undefined ? [] : typeShapeTree(ts, entry.rows[0].type, checker);
  return deeper.some((candidate) => candidate.label.startsWith('charAt'));
}
// We want: a mapped property to keep its name too, because Pick members dig
// the same way plain interface members do.
function testMappedPropertyEntryKeepsNamePlusType() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, row} = propertyRowFor(src, 'todo: TodoPreview', 'title');
  const entry = row === undefined ? undefined : propertyDigEntry(ts, checker, row);
  return entry !== undefined && entry.tokens.map((token) => token.text).join('') === 'title: string' && entry.rows.length === 1;
}
// We want: a typeless row to bail out, because openRow already guards them
// and the helper must agree instead of inventing a header.
function testTypelessRowBailsOut() {
  const {ts, checker} = specProgram(`const x: number = 1;`);
  const entry = propertyDigEntry(ts, checker, {label: 'x', kind: 'property', symbol: undefined, type: undefined});
  return entry === undefined;
}
const tests = [
  testPropertyEntryKeepsNamePlusType,
  testPropertyHeaderLinksValueType,
  testPropertyEntryOffersOneTypeRow,
  testPropertyTypeRowReachesStringMembers,
  testMappedPropertyEntryKeepsNamePlusType,
  testTypelessRowBailsOut,
];
export {tests};
