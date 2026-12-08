import {genericTargetInfo} from './genericTargetInfo.js';
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {specProgram} from '../spec-program.js';
const shapes = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nclass Box<T> { value!: T; }\nconst b: Box<string> = new Box<string>();\nconst todo: TodoPreview = { title: "Clean room", completed: false };\n`;
function infoForTypeNode(src, marker) {
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf(marker);
  let node = deepestNodeAtPosition(ts, sourceFile, offset);
  while (node !== undefined && ts.isTypeReferenceNode(node) === false) {
    node = node.parent;
  }
  const type = node === undefined ? undefined : checker.getTypeFromTypeNode(node);
  return {ts, checker, info: genericTargetInfo(ts, type, checker)};
}
// We want: a mapped instantiation to name its target and track its inputs,
// because the general Pick shape plus T = Todo is what the playground shows.
function testPickReferenceTracksTargetAndInputs() {
  const {checker, info} = infoForTypeNode(shapes, 'Pick<Todo');
  const names = info === undefined ? [] : info.params.map((param) => param.name);
  const inputs = info === undefined ? [] : info.argTypes.map((arg) => checker.typeToString(arg));
  const constrained = info !== undefined && info.params.length === 2 && info.params[1].constraint !== undefined;
  return info !== undefined && info.targetName === 'Pick' && names.join(',') === 'T,K' && inputs.join('|') === 'Todo|"title" | "completed"' && constrained && info.symbol !== undefined;
}
// We want: a direct reference to track its inputs from the inference record,
// because Box<string> names T = string with no alias detour.
function testDirectReferenceTracksInputs() {
  const {checker, info} = infoForTypeNode(shapes, 'Box<string>');
  const inputs = info === undefined ? [] : info.argTypes.map((arg) => checker.typeToString(arg));
  return info !== undefined && info.targetName === 'Box' && info.params.length === 1 && info.params[0].name === 'T' && info.params[0].constraint === undefined && inputs.join('|') === 'string';
}
// We want: a plain interface to offer no target, because Todo has no inputs
// to track and the dig stays a plain property walk.
function testPlainInterfaceOffersNoTarget() {
  const {info} = infoForTypeNode(shapes, 'interface Todo');
  return info === undefined;
}
// We want: a missing type to offer no target, because the sidebar must show
// its empty state instead of inventing a playground.
function testMissingTypeOffersNoTarget() {
  const {ts, checker} = specProgram(`const answer = 42;`);
  return genericTargetInfo(ts, undefined, checker) === undefined;
}
// We want: the alias-written arguments to survive in source order, because
// the inputs prefill from them instead of the sorted rendering.
function testAliasArgsKeepSourceOrder() {
  const {info} = infoForTypeNode(shapes, 'Pick<Todo');
  return info !== undefined && info.aliasArgs.length === 2 && info.aliasArgs[0] === 'Todo' && info.aliasArgs[1] === '"title" | "completed"';
}
// We want: direct references to carry no alias arguments, because their
// inputs already come from the written reference itself.
function testDirectReferenceHasNoAliasArgs() {
  const {info} = infoForTypeNode(shapes, 'Box<string>');
  return info !== undefined && info.aliasArgs.length === 0;
}
// We want: the constraint syntax to ride along, because the inputs box
// every part of `extends keyof T` instead of showing one dead string.
function testConstraintNodeRidesAlong() {
  const {ts, info} = infoForTypeNode(shapes, 'Pick<Todo');
  return info !== undefined && info.params[1].constraintNode !== undefined && ts.isTypeNode(info.params[1].constraintNode) && info.params[0].constraintNode === undefined;
}
const tests = [
  testPickReferenceTracksTargetAndInputs,
  testAliasArgsKeepSourceOrder,
  testDirectReferenceHasNoAliasArgs,
  testConstraintNodeRidesAlong,
  testDirectReferenceTracksInputs,
  testPlainInterfaceOffersNoTarget,
  testMissingTypeOffersNoTarget,
];
export {tests};
