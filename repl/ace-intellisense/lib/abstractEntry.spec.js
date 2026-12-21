import {specProgram} from '../spec-program.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {abstractEntry} from './abstractEntry.js';
function resolvedFor(src, marker) {
  const {ts, checker, sourceFile} = specProgram(src);
  const position = src.indexOf(marker);
  const reference = sourceFile === undefined ? undefined : typeReferenceAtName(ts, sourceFile, position);
  if (reference === undefined) {
    return {ts, checker, resolved: undefined, holder: undefined};
  }
  const resolved = checker.getTypeFromTypeNode(reference);
  const holder = checker.getSymbolAtLocation(reference.typeName);
  return {ts, checker, resolved, holder, node: reference};
}
// We want: the entry to name the holder with its inputs, because boxes and
// rows dig instantiations no reference spells and the label must travel
// with the view.
function testAbstractEntrySpellsHolderView() {
  const src = `type Double<Value> = [Value, Value];\ntype DoubleString = Double<string>;\ndeclare const doubled: DoubleString;`;
  const {ts, checker, resolved, holder} = resolvedFor(src, 'Double<string>');
  if (resolved === undefined) {
    return false;
  }
  const entry = abstractEntry(ts, checker, 'Double<string>', resolved, undefined, holder);
  return (
    entry !== undefined &&
    entry.label === 'Double<string>' &&
    entry.symbol.name === 'Double' &&
    entry.generic.qualified === 'Double' &&
    JSON.stringify(entry.generic.args) === JSON.stringify(['string'])
  );
}
// We want: a parameter-less target to decline, because the caller's next
// path owns the resolved shape and must not lose it to an empty abstract.
function testAbstractEntryDeclinesBareTarget() {
  const src = `type Plain = number;\ndeclare const plain: Plain;`;
  const {ts, checker, resolved, holder} = resolvedFor(src, 'Plain;');
  if (resolved === undefined) {
    return false;
  }
  return abstractEntry(ts, checker, 'Plain', resolved, undefined, holder) === undefined;
}
export const tests = [
  testAbstractEntrySpellsHolderView,
  testAbstractEntryDeclinesBareTarget,
  testWrittenNodePrefillsLostArguments,
];
// We want: a written node to prefill what the evaluated type lost, because
// a mapped instantiation reports no type arguments while its syntax still
// spells them.
function testWrittenNodePrefillsLostArguments() {
  const src = `type PartialTodo = Partial<Todo>;\ninterface Todo { title: string; }`;
  const {ts, checker, resolved, holder, node} = resolvedFor(src, 'Partial<Todo>');
  if (resolved === undefined || node === undefined) {
    return false;
  }
  const entry = abstractEntry(ts, checker, 'Partial<Todo>', resolved, undefined, holder, node);
  return entry !== undefined && entry.generic.qualified === 'Partial' && JSON.stringify(entry.generic.args) === JSON.stringify(['Todo']);
}
