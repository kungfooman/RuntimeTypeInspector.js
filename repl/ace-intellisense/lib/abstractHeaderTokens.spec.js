import {abstractGenericInfo} from './abstractGenericInfo.js';
import {abstractHeaderTokens} from './abstractHeaderTokens.js';
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {specProgram} from '../spec-program.js';
function holderFor(src, marker) {
  const {ts, checker, sourceFile} = specProgram(src);
  const position = src.indexOf(marker);
  const node = sourceFile === undefined || position === -1 ? undefined : deepestNodeAtPosition(ts, sourceFile, position);
  const hovered = node === undefined ? undefined : checker.getTypeAtLocation(node);
  return {ts, checker, hovered};
}
function infoFor(src, marker) {
  const {ts, checker, hovered} = holderFor(src, marker);
  const info = hovered === undefined ? undefined : abstractGenericInfo(ts, hovered, checker);
  return {checker, info};
}
// We want: the abstract header to spell Double<Value>, because the user
// clicked the alias name and the resolved tuple shape would dump every
// array member instead.
function testAbstractHeaderSpellsAlias() {
  const {info} = infoFor(`type Double<Value> = [Value, Value];\ndeclare const d: Double<string>;`, 'Double<string>');
  if (info === undefined) {
    return false;
  }
  const tokens = abstractHeaderTokens(info.targetName, info.params);
  const texts = tokens.map((token) => token.text);
  return JSON.stringify(texts) === JSON.stringify(['Double', '<', 'Value', '>']);
}
// We want: the bare parameter to link its live input, because with no
// constraint there is no shape to dig but there is still an input to type
// into, and the Type header is where the user meets the parameter first.
function testAbstractHeaderLinksBareParameterToInput() {
  const {info} = infoFor(`type Double<Value> = [Value, Value];\ndeclare const d: Double<string>;`, 'Double<string>');
  if (info === undefined) {
    return false;
  }
  const tokens = abstractHeaderTokens(info.targetName, info.params);
  const param = tokens[2];
  return param.text === 'Value' && param.param === 0 && param.symbol?.name === 'Value';
}
// We want: the constrained parameter to link the constraint, because
// Capped<Item extends string> digs string, the same type the Inputs
// section boxes.
function testAbstractHeaderLinksConstraint() {
  const {checker, info} = infoFor(`type Capped<Item extends string> = [Item];\ndeclare const c: Capped<string>;`, 'Capped<string>');
  if (info === undefined) {
    return false;
  }
  const tokens = abstractHeaderTokens(info.targetName, info.params);
  const param = tokens[2];
  const linked = param.type === undefined ? '' : checker.typeToString(param.type);
  return param.link === 'type' && linked === 'string' && param.symbol?.name === 'Item';
}
// We want: several parameters to separate with commas, because Pair reads
// Pair<First, Second>, never Pair<FirstSecond>.
function testAbstractHeaderSeparatesParameters() {
  const {info} = infoFor(`type Pair<First, Second> = [First, Second];\ndeclare const p: Pair<string, number>;`, 'Pair<string, number>');
  if (info === undefined) {
    return false;
  }
  const tokens = abstractHeaderTokens(info.targetName, info.params);
  const texts = tokens.map((token) => token.text);
  return JSON.stringify(texts) === JSON.stringify(['Pair', '<', 'First', ', ', 'Second', '>']);
}
export const tests = [
  testAbstractHeaderSpellsAlias,
  testAbstractHeaderLinksBareParameterToInput,
  testAbstractHeaderLinksConstraint,
  testAbstractHeaderSeparatesParameters,
];
