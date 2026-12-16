import {aliasMemberInfo} from './aliasMemberInfo.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {specProgram, specService} from '../spec-program.js';
const shapes = `type x = 1 | 2;\ntype y = x | 3;\ntype z = y | 4;\ninterface Box<Value> { value: Value; }\ntype Pair = Box<string> & { tag: string };\nconst seen: z = 4;`;
/** @param {string} marker */
function infoForAlias(marker) {
  const {ts, checker, sourceFile} = specProgram(shapes);
  if (sourceFile === undefined) {
    return {ts, checker, info: undefined};
  }
  const offset = shapes.indexOf(marker) + 2;
  const reference = typeReferenceAtName(ts, sourceFile, offset);
  const type = reference === undefined ? undefined : checker.getTypeFromTypeNode(reference);
  return {ts, checker, info: aliasMemberInfo(ts, type, checker)};
}
/** @param {string} marker */
function infoForHover(marker) {
  const {ts, checker, sourceFile} = specProgram(shapes);
  if (sourceFile === undefined) {
    return {ts, checker, info: undefined};
  }
  const offset = shapes.indexOf(marker) + 2;
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  return {ts, checker, info: aliasMemberInfo(ts, hovered, checker)};
}
// We want: a nested alias to keep its written members, because digging
// `z` must box `y` and `4` instead of flattening to literals.
function testNestedAliasKeepsWrittenMembers() {
  const {checker, info} = infoForAlias(': z =');
  if (info === undefined) {
    return false;
  }
  return info.symbol.name === 'z' && info.members.length === 2 && info.members[0].text === 'y' && checker.typeToString(info.members[0].type) === 'y' && info.members[1].text === '4';
}
// We want: a chained member to recurse, because `y` inside `z` digs its
// own written shape instead of stopping at literals.
function testChainedMemberKeepsOwnMembers() {
  const {info} = infoForAlias('= y | 4');
  return info !== undefined && info.symbol.name === 'y' && info.members.length === 2 && info.members[0].text === 'x';
}
// We want: an intersection alias to box its parts too, because `&`
// members dig the same way `|` members do.
function testIntersectionAliasKeepsMembers() {
  const {info} = infoForHover('Pair = Box');
  return info !== undefined && info.symbol.name === 'Pair' && info.members.length === 2 && info.members[0].text === 'Box<string>';
}
// We want: plain interfaces to offer no members, because `Todo` has no
// written union and stays on the property walk.
function testPlainInterfaceOffersNoMembers() {
  const src = `interface Todo { title: string; }\nconst todo: Todo = { title: "a" };`;
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf('todo: Todo'), [{kind: 'text', text: ''}]);
  return aliasMemberInfo(ts, hovered, checker) === undefined;
}
// We want: the alias name hover to match the reference dig, because
// Ctrl+clicking `z` itself must land on the same written shape.
function testAliasNameHoverMatchesReference() {
  const {info} = infoForHover('z = y');
  return info !== undefined && info.symbol.name === 'z' && info.members.length === 2 && info.members[0].text === 'y';
}
// We want: a JSDoc union alias to box its written members too, because the
// type expression wraps the same union TypeScript spells directly.
function testJsdocUnionKeepsWrittenMembers() {
  const src = `/** @typedef {1 | 2} X */\n/** @typedef {X | 3} Y */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'Y');
  const declared = symbol === undefined ? undefined : checker.getDeclaredTypeOfSymbol(symbol);
  const info = aliasMemberInfo(ts, declared, checker);
  return info !== undefined && info.symbol.name === 'Y' && info.members.length === 2 && info.members[0].text === 'X';
}
const tests = [
  testNestedAliasKeepsWrittenMembers,
  testChainedMemberKeepsOwnMembers,
  testIntersectionAliasKeepsMembers,
  testPlainInterfaceOffersNoMembers,
  testAliasNameHoverMatchesReference,
  testJsdocUnionKeepsWrittenMembers,
];
export {tests};
