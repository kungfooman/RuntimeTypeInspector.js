import {specProgram} from '../spec-program.js';
import {aliasMemberInfo} from './aliasMemberInfo.js';
import {keyofAliasInfo} from './keyofAliasInfo.js';
import {boxTokens} from './boxTokens.js';
import {boxPath} from './boxPath.js';
import {developedAliasTokens} from './developedAliasTokens.js';
const shapes = `interface Todo {
  title: string;
  description: string;
  completed: boolean;
}
type TodoTitleOrDone = Pick<Todo, "title"> & {completed: boolean};
type TodoKeys = keyof Todo;
type DoubleValue<A> = [A, A];
type Outer = {box: DoubleValue<"title">} & {flag: boolean};
`;
/**
 * Finds the intersection alias info, because every case below starts from
 * the members behind `both`'s click.
 * @param {object} program - The spec program with checker and source.
 * @returns {import('./aliasMemberInfo.js').AliasMemberInfo} The alias members.
 */
function aliasFor(program) {
  const {ts, checker, sourceFile} = program;
  let target;
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === 'TodoTitleOrDone') {
      target = node;
    }
  });
  const symbol = checker.getSymbolAtLocation(target.name);
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  return aliasMemberInfo(ts, type, checker);
}
/**
 * Joins token texts, because the splice contract is textual while the
 * clickability contract reads the token fields.
 * @param {Array} tokens - The mixed box and header tokens.
 * @returns {string} The rendered text.
 */
function textOf(tokens) {
  return tokens.map((token) => token.text).join('');
}
// An empty expansion matches boxing the whole node, because the developed
// header must start from exactly the formula the plain header shows.
function testEmptyDevelopedMatchesWholeNodeBoxing() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasFor(program);
  const actual = textOf(developedAliasTokens(ts, checker, alias, []));
  const expected = textOf(boxTokens(ts, checker, alias.node, []));
  return actual === expected;
}
// Developing the Pick side keeps the object side written, because one side
// develops in place while the other stays on its formula.
function testDevelopedPickSideKeepsObjectSide() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasFor(program);
  const text = textOf(developedAliasTokens(ts, checker, alias, [0]));
  if (text.includes('{ title: string; }') === false) {
    return false;
  }
  if (text.includes('{completed: boolean}') === false) {
    return false;
  }
  return text.includes(' & ') === true;
}
// An unknown index is ignored, because a stale expansion list must degrade
// to the written formula instead of crashing the header.
function testUnknownIndexIgnored() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasFor(program);
  const actual = textOf(developedAliasTokens(ts, checker, alias, [7]));
  const expected = textOf(boxTokens(ts, checker, alias.node, []));
  return actual === expected;
}
// The developed side stays clickable, because the developed property must
// still drill to its declaration like every other header token.
function testDevelopedTokensStayClickable() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasFor(program);
  const tokens = developedAliasTokens(ts, checker, alias, [0]);
  const title = tokens.find((token) => token.text === 'title');
  if (title === undefined || title.link !== 'property' || title.type === undefined) {
    return false;
  }
  const sibling = tokens.find((token) => token.text.includes('completed') && token.type !== undefined);
  return sibling !== undefined;
}
// Written sides carry their member index, because a click on the formula
// must develop the side instead of drilling away, while inner parts keep
// drilling.
function testWrittenSidesCarryMemberIndex() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasFor(program);
  const tokens = developedAliasTokens(ts, checker, alias, []);
  if (tokens[0].side !== 0) {
    return false;
  }
  const separator = tokens[1];
  if (separator.text !== ' & ' || separator.side !== undefined) {
    return false;
  }
  const developed = developedAliasTokens(ts, checker, alias, [0]);
  if (developed[0].side !== undefined) {
    return false;
  }
  return true;
}
// A keyof alias keeps its operator, because its node is a type operator
// with one shared operand instead of per-member syntax.
function testKeyofAliasKeepsOperator() {
  const program = specProgram(shapes);
  const {ts, checker, sourceFile} = program;
  let target;
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === 'TodoKeys') {
      target = node;
    }
  });
  if (target === undefined) {
    return false;
  }
  const symbol = checker.getSymbolAtLocation(target.name);
  const info = keyofAliasInfo(ts, checker, symbol);
  if (info === undefined) {
    return false;
  }
  const actual = textOf(developedAliasTokens(ts, checker, info, []));
  const expected = textOf(boxTokens(ts, checker, info.node, []));
  return actual === expected && actual.includes('keyof Todo') === true;
}
/**
 * Finds one alias declaration by name, because the nested cases start
 * from a different alias than the intersection cases.
 * @param {object} program - The spec program with checker and source.
 * @param {string} name - The alias name to look up.
 * @returns {import('./aliasMemberInfo.js').AliasMemberInfo} The alias members.
 */
function aliasNamed(program, name) {
  const {ts, checker, sourceFile} = program;
  let target;
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === name) {
      target = node;
    }
  });
  const symbol = checker.getSymbolAtLocation(target.name);
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  return aliasMemberInfo(ts, type, checker);
}
// A nested reference box develops to its evaluation, because the spelling
// names a template while the value is already fully bound.
function testNestedPathDevelopsInnerBox() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasNamed(program, 'Outer');
  const base = developedAliasTokens(ts, checker, alias, []);
  const target = base.flatMap((token) => token.parts ?? []).find((part) => part.text === 'DoubleValue<"title">');
  if (target === undefined) {
    return false;
  }
  const path = boxPath(base, target);
  if (path === undefined) {
    return false;
  }
  const text = textOf(developedAliasTokens(ts, checker, alias, [path]));
  if (text.includes('["title", "title"]') === false) {
    return false;
  }
  if (text.includes('{box: ') === false) {
    return false;
  }
  return text.includes('{flag: boolean}') === true;
}
// An unknown nested path is ignored, because a stale address must degrade
// to the written formula instead of crashing the header.
function testUnknownNestedPathIgnored() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasFor(program);
  const actual = textOf(developedAliasTokens(ts, checker, alias, [[0, 99], [5]]));
  const expected = textOf(boxTokens(ts, checker, alias.node, []));
  return actual === expected;
}
// A member path wins over a nested path beneath it, because replacing the
// whole side leaves no box for the stale nested address to name.
function testMemberPathWinsOverNestedPath() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasFor(program);
  const actual = textOf(developedAliasTokens(ts, checker, alias, [[0], [0, 1]]));
  const expected = textOf(developedAliasTokens(ts, checker, alias, [0]));
  return actual === expected;
}
// A developed nested box keeps its origin handle but drops its side,
// because clicking it must drill where the undeveloped box would have gone
// instead of matching the formula tree a second time.
function testDevelopedWrapperKeepsOriginHandle() {
  const program = specProgram(shapes);
  const {ts, checker} = program;
  const alias = aliasNamed(program, 'Outer');
  const base = developedAliasTokens(ts, checker, alias, []);
  const target = base.flatMap((token) => token.parts ?? []).find((part) => part.text === 'DoubleValue<"title">');
  if (target === undefined) {
    return false;
  }
  const path = boxPath(base, target);
  if (path === undefined) {
    return false;
  }
  const developed = developedAliasTokens(ts, checker, alias, [path]);
  const [wrapper, , sibling] = developed;
  if (wrapper.side !== undefined) {
    return false;
  }
  if (wrapper.type === undefined || wrapper.symbol === undefined || wrapper.node === undefined) {
    return false;
  }
  return sibling !== undefined && sibling.side === 1;
}
export const tests = [testEmptyDevelopedMatchesWholeNodeBoxing, testDevelopedPickSideKeepsObjectSide, testUnknownIndexIgnored, testDevelopedTokensStayClickable, testWrittenSidesCarryMemberIndex, testKeyofAliasKeepsOperator, testNestedPathDevelopsInnerBox, testUnknownNestedPathIgnored, testMemberPathWinsOverNestedPath, testDevelopedWrapperKeepsOriginHandle];
