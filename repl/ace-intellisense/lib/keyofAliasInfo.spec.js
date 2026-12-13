import {specProgram} from '../spec-program.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {keyofAliasInfo} from './keyofAliasInfo.js';
const shapes = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoKeys = keyof Todo;\ntype Boxed<Value> = [Value];\ntype Plain = number;\nconst keys: TodoKeys = "title";`;
function symbolFor(marker) {
  const {ts, checker, sourceFile} = specProgram(shapes);
  if (sourceFile === undefined) {
    return {ts, checker, symbol: undefined};
  }
  const reference = typeReferenceAtName(ts, sourceFile, shapes.indexOf(marker) + 2);
  const symbol = reference === undefined ? undefined : checker.getSymbolAtLocation(reference.typeName);
  return {ts, checker, symbol};
}
function declSymbolFor(name) {
  const {ts, checker, sourceFile} = specProgram(shapes);
  if (sourceFile === undefined) {
    return {ts, checker, symbol: undefined};
  }
  const decl = sourceFile.statements.find((statement) => {
    return ts.isTypeAliasDeclaration(statement) && statement.name.getText() === name;
  });
  const symbol = decl === undefined ? undefined : checker.getSymbolAtLocation(decl.name);
  return {ts, checker, symbol};
}
// We want: the written operator to survive with one row per key, because
// resolving `TodoKeys` drops the alias link while the reference name still
// points at the declaration.
function testKeyofReferenceKeepsOperatorAndKeys() {
  const {ts, checker, symbol} = symbolFor(': TodoKeys =');
  const info = keyofAliasInfo(ts, checker, symbol);
  if (info === undefined) {
    return false;
  }
  const names = info.members.map((member) => member.text);
  return (
    info.symbol.name === 'TodoKeys' &&
    ts.isTypeOperatorNode(info.node) &&
    JSON.stringify(names) === JSON.stringify(['"title"', '"description"', '"completed"']) &&
    info.members.every((member) => checker.typeToString(member.type) === member.text)
  );
}
// We want: the declaration name to recover the same view, because hovering
// the alias name leaves the same link-less union behind.
function testKeyofDeclarationNameRecovers() {
  const {ts, checker, symbol} = declSymbolFor('TodoKeys');
  const info = keyofAliasInfo(ts, checker, symbol);
  return info !== undefined && info.members.length === 3;
}
// We want: a parameterized alias to decline, because `Boxed<Value>` owns
// its inputs and must not collapse to key rows.
function testKeyofGenericAliasDeclines() {
  const {ts, checker, symbol} = declSymbolFor('Boxed');
  return keyofAliasInfo(ts, checker, symbol) === undefined;
}
// We want: a non-keyof alias to decline, because `Plain` owns the plain
// resolved view already.
function testKeyofPlainAliasDeclines() {
  const {ts, checker, symbol} = declSymbolFor('Plain');
  return keyofAliasInfo(ts, checker, symbol) === undefined;
}
export const tests = [
  testKeyofReferenceKeepsOperatorAndKeys,
  testKeyofDeclarationNameRecovers,
  testKeyofGenericAliasDeclines,
  testKeyofPlainAliasDeclines,
];
