import {abstractGenericInfo} from './abstractGenericInfo.js';
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {holderSymbolAtPosition} from './holderSymbolAtPosition.js';
import {specProgram, specService} from '../spec-program.js';
function holderFor(src, marker) {
  const {ts, checker, sourceFile} = specProgram(src);
  const position = src.indexOf(marker);
  const node = sourceFile === undefined || position === -1 ? undefined : deepestNodeAtPosition(ts, sourceFile, position);
  const hovered = node === undefined ? undefined : checker.getTypeAtLocation(node);
  return {ts, checker, hovered};
}
// We want: the abstract alias to expose its parameter, because clicking
// Double must offer a T input instead of landing on a dead abstract view.
function testAbstractAliasExposesParameter() {
  const {ts, checker, hovered} = holderFor(`type Double<T> = [T, T];\ndeclare const d: Double<string>;`, 'Double<string>');
  const info = hovered === undefined ? undefined : abstractGenericInfo(ts, hovered, checker);
  return info !== undefined && info.targetName === 'Double' && info.params.length === 1 && info.params[0].name === 'T';
}
// We want: the constraint syntax to survive, because the input boxes the
// constraint and the prefill can offer it back.
function testAbstractAliasKeepsConstraintNode() {
  const {ts, checker, hovered} = holderFor(`type Capped<T extends string> = [T, T];\ndeclare const c: Capped<string>;`, 'Capped<string>');
  const info = hovered === undefined ? undefined : abstractGenericInfo(ts, hovered, checker);
  const constraint = info === undefined ? undefined : info.params[0].constraintNode;
  return info !== undefined && constraint !== undefined && constraint.getText() === 'string';
}
// We want: the holder symbol to survive, because the declaration preview
// shows the alias line the inputs specialize.
function testAbstractAliasKeepsHolderSymbol() {
  const {ts, checker, hovered} = holderFor(`type Double<T> = [T, T];\ndeclare const d: Double<string>;`, 'Double<string>');
  const info = hovered === undefined ? undefined : abstractGenericInfo(ts, hovered, checker);
  return info !== undefined && info.symbol.name === 'Double';
}
// We want: a plain alias to stay undefined, because with no parameters
// there is no input to offer and the plain view stays as it is.
function testPlainAliasStaysUndefined() {
  const {ts, checker, hovered} = holderFor(`type X = 1 | 2;\ndeclare const v: X;`, 'v: X');
  const info = hovered === undefined ? undefined : abstractGenericInfo(ts, hovered, checker);
  return hovered !== undefined && info === undefined;
}
// We want: a generic interface to qualify too, because Box names its
// parameter the same way an alias does.
function testGenericInterfaceQualifies() {
  const {ts, checker, hovered} = holderFor(`interface Box<T> { value: T; }\ndeclare const b: Box<number>;`, 'Box<number>');
  const info = hovered === undefined ? undefined : abstractGenericInfo(ts, hovered, checker);
  return info !== undefined && info.targetName === 'Box' && info.params.length === 1;
}
// We want: the holder symbol to stand in for an unlinkable type, because a
// variadic spread leaves the hovered alias with neither alias nor symbol,
// while the name at the cursor still resolves to the holder.
function testHolderSymbolCoversUnlinkableAlias() {
  const src = `type Double<Value> = [Value, Value];\ntype Triple<Value> = [Value, ...Double<Value>];`;
  const {ts, checker, sourceFile} = specProgram(src);
  const position = src.indexOf('Triple<') + 1;
  const symbol = sourceFile === undefined ? undefined : holderSymbolAtPosition(ts, sourceFile, position, checker);
  const info = symbol === undefined ? undefined : abstractGenericInfo(ts, undefined, checker, symbol);
  return info !== undefined && info.targetName === 'Triple' && info.params.length === 1 && info.params[0].name === 'Value';
}
// We want: a JSDoc holder to expose its template parameter, because the
// template tag next to the typedef declares the input the live view fills.
function testJsdocHolderExposesParameter() {
  const src = `/** @template T\n * @typedef {T} Box */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const position = src.indexOf('Box */') + 1;
  const symbol = sourceFile === undefined ? undefined : holderSymbolAtPosition(ts, sourceFile, position, checker);
  const info = symbol === undefined ? undefined : abstractGenericInfo(ts, undefined, checker, symbol);
  return info !== undefined && info.targetName === 'Box' && info.params.length === 1 && info.params[0].name === 'T';
}
// We want: a JSDoc typedef with split template tags to open one input per
// tag, because the abstract view reads the same parameter list the checker
// does, and reading only the first tag leaves Flip one input short.
function testJsdocSplitTemplatesOpenEveryInput() {
  const src = `/**
   * @template A
   * @template B
   * @typedef {[B, A]} Flip
   */
  const keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = symbols.find((candidate) => candidate.name === 'Flip');
  const info = abstractGenericInfo(ts, undefined, checker, symbol);
  const names = info === undefined ? [] : info.params.map((param) => param.name);
  return JSON.stringify(names) === JSON.stringify(['A', 'B']);
}
export const tests = [
  testJsdocSplitTemplatesOpenEveryInput,
  testAbstractAliasExposesParameter,
  testAbstractAliasKeepsConstraintNode,
  testAbstractAliasKeepsHolderSymbol,
  testPlainAliasStaysUndefined,
  testGenericInterfaceQualifies,
  testHolderSymbolCoversUnlinkableAlias,
  testJsdocHolderExposesParameter,
];
