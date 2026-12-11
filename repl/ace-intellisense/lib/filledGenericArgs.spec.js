import {filledGenericArgs} from './filledGenericArgs.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {genericTargetInfo} from './genericTargetInfo.js';
import {specProgram} from '../spec-program.js';
function pickInfoFor(src, marker) {
  const {ts, checker, sourceFile} = specProgram(src);
  const offset = src.indexOf(marker) + 2;
  const reference = typeReferenceAtName(ts, sourceFile, offset);
  const resolved = reference === undefined ? undefined : checker.getTypeFromTypeNode(reference);
  const info = resolved === undefined ? undefined : genericTargetInfo(ts, resolved, checker);
  const written = reference === undefined || reference.typeArguments === undefined ? [] : reference.typeArguments.map((arg) => arg.getText());
  return {ts, checker, info, written};
}
// We want: the alias-bound inputs to prefill the generic view, because
// `todo: TodoPreview` writes no arguments while the alias binds both, and
// empty inputs error the live specialization. The real lib program is
// needed here, because Pick itself lives there.
function testAliasBoundInputsPrefill() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, info, written} = pickInfoFor(src, 'TodoPreview = {');
  if (info === undefined) {
    return false;
  }
  const filled = filledGenericArgs(ts, checker, written, info.argTypes);
  return written.length === 0 && filled.length === 2 && filled[0] === 'Todo' && filled[1] === '"completed" | "title"';
}
// We want: written arguments to survive untouched, because direct
// references like `Box<string>` already say what they mean.
function testWrittenInputsSurvive() {
  const src = `interface Box<Value> { value: Value; }\nconst box: Box<string> = { value: "hi" };`;
  const {ts, checker, info, written} = pickInfoFor(src, 'Box<string>');
  if (info === undefined) {
    return false;
  }
  const filled = filledGenericArgs(ts, checker, written, info.argTypes);
  return filled.length === 1 && filled[0] === 'string';
}
// We want: a partial write to fill only its tail, because the first input
// is the user's word and only the rest is the alias's.
function testPartialWriteFillsTail() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, info} = pickInfoFor(src, 'TodoPreview = {');
  if (info === undefined) {
    return false;
  }
  const filled = filledGenericArgs(ts, checker, ['Todo'], info.argTypes);
  return filled.length === 2 && filled[0] === 'Todo' && filled[1] === '"completed" | "title"';
}
const tests = [
  testAliasBoundInputsPrefill,
  testWrittenInputsSurvive,
  testPartialWriteFillsTail,
];
export {tests};
