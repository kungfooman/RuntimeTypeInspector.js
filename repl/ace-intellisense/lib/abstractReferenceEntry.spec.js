import {abstractReferenceEntry} from './abstractReferenceEntry.js';
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {specProgram} from '../spec-program.js';
function referenceFor(src, declMarker, refText) {
  const {ts, checker, sourceFile} = specProgram(src);
  const at = src.indexOf(declMarker);
  const position = at === -1 ? -1 : src.indexOf(refText, at);
  const node = sourceFile === undefined || position === -1 ? undefined : deepestNodeAtPosition(ts, sourceFile, position);
  if (node === undefined) {
    return {ts, checker, resolved: undefined, written: []};
  }
  const reference = ts.isTypeReferenceNode(node) ? node : node.parent;
  if (reference === undefined || ts.isTypeReferenceNode(reference) === false) {
    return {ts, checker, resolved: undefined, written: []};
  }
  const resolved = checker.getTypeFromTypeNode(reference);
  const typeArguments = reference.typeArguments === undefined ? [] : reference.typeArguments;
  const written = typeArguments.map((arg) => arg.getText());
  return {ts, checker, resolved, written};
}
// We want: the unbound parameter to blank the input, because probing the
// bare Value name dies with unknown name while a blank input invites a
// type that evaluates.
function testUnboundParameterBlanksInput() {
  const src = `type Double<Value> = [Value, Value];\ntype Quad<Value> = [...Double<Value>, ...Double<Value>];`;
  const {ts, checker, resolved, written} = referenceFor(src, 'type Quad<', 'Double<Value>');
  if (resolved === undefined) {
    return false;
  }
  const built = abstractReferenceEntry(ts, checker, resolved, written, undefined);
  return built !== undefined && JSON.stringify(built.generic.args) === JSON.stringify(['']);
}
// We want: the live outer value to substitute in, because Quad's view
// already evaluated Value and the nested Double must follow it instead
// of restarting from the bare name.
function testLiveOuterValueSubstitutes() {
  const src = `type Double<Value> = [Value, Value];\ntype Quad<Value> = [...Double<Value>, ...Double<Value>];`;
  const {ts, checker, resolved, written} = referenceFor(src, 'type Quad<', 'Double<Value>');
  if (resolved === undefined) {
    return false;
  }
  const outer = {params: [{name: 'Value'}], args: ['boolean']};
  const built = abstractReferenceEntry(ts, checker, resolved, written, outer);
  return built !== undefined && JSON.stringify(built.generic.args) === JSON.stringify(['boolean']);
}
// We want: the concrete spelling to pass through, because Double<string>
// already evaluates and must not blank a working input.
function testConcreteSpellingPassesThrough() {
  const src = `type Double<Value> = [Value, Value];\ndeclare const d: Double<string>;`;
  const {ts, checker, resolved, written} = referenceFor(src, 'declare const d', 'Double<string>');
  if (resolved === undefined) {
    return false;
  }
  const built = abstractReferenceEntry(ts, checker, resolved, written, undefined);
  return built !== undefined && JSON.stringify(built.generic.args) === JSON.stringify(['string']);
}
// We want: a plain alias to decline, because with no parameters there is
// no input to offer and the existing views stay as they are.
function testPlainAliasDeclines() {
  const src = `type X = 1 | 2;\ndeclare const v: X;`;
  const {ts, checker, resolved, written} = referenceFor(src, 'declare const v', 'X');
  if (resolved === undefined) {
    return false;
  }
  return abstractReferenceEntry(ts, checker, resolved, written, undefined) === undefined;
}
// We want: the header to spell the alias, because the user clicked its
// name and the resolved shape would hide which alias the input feeds.
function testHeaderSpellsAlias() {
  const src = `type Double<Value> = [Value, Value];\ntype Quad<Value> = [...Double<Value>, ...Double<Value>];`;
  const {ts, checker, resolved, written} = referenceFor(src, 'type Quad<', 'Double<Value>');
  if (resolved === undefined) {
    return false;
  }
  const built = abstractReferenceEntry(ts, checker, resolved, written, undefined);
  const texts = built === undefined ? [] : built.tokens.map((token) => token.text);
  return JSON.stringify(texts) === JSON.stringify(['Double', '<', 'Value', '>']);
}
export const tests = [
  testUnboundParameterBlanksInput,
  testLiveOuterValueSubstitutes,
  testConcreteSpellingPassesThrough,
  testPlainAliasDeclines,
  testHeaderSpellsAlias,
];
