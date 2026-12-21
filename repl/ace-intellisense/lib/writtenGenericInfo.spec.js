import {specProgram, specService} from '../spec-program.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {writtenGenericInfo} from './writtenGenericInfo.js';
function referenceFor(src, marker) {
  const {ts, checker, sourceFile} = specProgram(src);
  const position = src.indexOf(marker);
  const reference = sourceFile === undefined ? undefined : typeReferenceAtName(ts, sourceFile, position);
  return {ts, checker, reference};
}
// We want: the spread instantiation to recover its written inputs, because
// the checker reports four element types with no alias link while the user
// clicked two written arguments on a two parameter alias.
function testWrittenGenericSpellsInstantiation() {
  const src = `type DSDF<First, Second> = [...Double<Second>, ...Double<keyof Todo>];\ntype Double<Value> = [Value, Value];\ninterface Todo { title: string; }\ndeclare const dsdf: DSDF<string, number>;`;
  const {ts, checker, reference} = referenceFor(src, 'DSDF<string');
  if (reference === undefined) {
    return false;
  }
  const view = writtenGenericInfo(ts, checker, reference);
  if (view === undefined) {
    return false;
  }
  const names = view.generic.params.map((param) => param.name);
  const inputs = view.generic.argTypes.map((arg) => checker.typeToString(arg));
  return (
    view.symbol.name === 'DSDF' &&
    view.generic.qualified === 'DSDF' &&
    JSON.stringify(names) === JSON.stringify(['First', 'Second']) &&
    JSON.stringify(view.generic.args) === JSON.stringify(['string', 'number']) &&
    JSON.stringify(inputs) === JSON.stringify(['string', 'number'])
  );
}
// We want: a mismatched count to decline, because Pair<string> binds only
// one of two parameters and the abstract view already owns that recovery.
function testWrittenGenericDeclinesMismatchedCount() {
  const src = `type Pair<First, Second> = [First, Second];\ndeclare const p: Pair<string>;`;
  const {ts, checker, reference} = referenceFor(src, 'Pair<string');
  if (reference === undefined) {
    return false;
  }
  return writtenGenericInfo(ts, checker, reference) === undefined;
}
// We want: an argument-less alias to decline, because TodoKeys writes no
// arguments and the member view already owns that path.
function testWrittenGenericDeclinesMissingArguments() {
  const src = `type TodoKeys = keyof Todo;\ninterface Todo { title: string; }\ndeclare const keys: TodoKeys;`;
  const {ts, checker, reference} = referenceFor(src, 'TodoKeys;');
  if (reference === undefined) {
    return false;
  }
  return writtenGenericInfo(ts, checker, reference) === undefined;
}
// We want: a JSDoc reference to recover its written inputs, because the
// template tag declares the parameter the reference spells at the cursor.
function testJsdocReferenceSpellsInstantiation() {
  const src = `/** @template T\n * @typedef {T} Box */\n/** @typedef {Box<6>} X */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const position = src.indexOf('Box<6>');
  const reference = sourceFile === undefined ? undefined : typeReferenceAtName(ts, sourceFile, position);
  if (reference === undefined) {
    return false;
  }
  const view = writtenGenericInfo(ts, checker, reference);
  return view !== undefined && view.symbol.name === 'Box' && view.generic.args.length === 1 && view.generic.args[0] === '6';
}
export const tests = [
  testWrittenGenericSpellsInstantiation,
  testWrittenGenericDeclinesMismatchedCount,
  testWrittenGenericDeclinesMissingArguments,
  testJsdocReferenceSpellsInstantiation,
];
