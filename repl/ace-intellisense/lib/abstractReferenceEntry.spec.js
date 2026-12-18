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
  return {ts, checker, sourceFile, resolved, written};
}
/**
 * Builds the enclosing view scope for one alias the way the editor does:
 * every parameter carries its checker symbol next to its name, because the
 * nested reference matches its arguments to the outer inputs by symbol.
 * @param {object} ts - The TypeScript compiler API.
 * @param {object} checker - The program checker.
 * @param {object} sourceFile - The demo file.
 * @param {string} aliasName - The enclosing alias.
 * @param {Array<string>} args - The live values, positionally.
 * @returns {object} The outer scope.
 */
function outerScope(ts, checker, sourceFile, aliasName, args) {
  const declaration = sourceFile.statements.find((statement) => {
    return ts.isTypeAliasDeclaration(statement) && statement.name.text === aliasName;
  });
  const declared = declaration === undefined ? [] : ts.getEffectiveTypeParameterDeclarations(declaration);
  const params = declared.map((param) => {
    return {name: param.name.text, symbol: checker.getSymbolAtLocation(param.name)};
  });
  return {params, args};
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
  const {ts, checker, sourceFile, resolved, written} = referenceFor(src, 'type Quad<', 'Double<Value>');
  if (resolved === undefined) {
    return false;
  }
  const outer = outerScope(ts, checker, sourceFile, 'Quad', ['boolean']);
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
// We want: the holder behind a look-through to win, because the Double
// box inside the DoubleString preview resolves through the viewed alias
// while only the reference name still points at Double, so without the
// handle the view loops back onto DoubleString itself.
function testHolderBehindLookThroughWins() {
  const src = `type Double<Value> = [Value, Value];\ntype DoubleString = Double<string>;`;
  const {ts, checker, sourceFile} = specProgram(src);
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'DoubleString');
  const resolved = symbol === undefined ? undefined : checker.getDeclaredTypeOfSymbol(symbol);
  const holder = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'Double');
  if (resolved === undefined || holder === undefined) {
    return false;
  }
  const built = abstractReferenceEntry(ts, checker, resolved, ['string'], undefined, holder);
  return built !== undefined && built.generic.qualified === 'Double' && JSON.stringify(built.generic.args) === JSON.stringify(['string']);
}
// We want: a parameter handle to decline, because it declares no previewable
// line and the holder preview is what explains the enclosing view.
function testParameterHolderDeclines() {
  const src = `type Double<Value> = [Value, Value];\ntype Quad<Value> = [...Double<Value>, ...Double<Value>];`;
  const {ts, checker, sourceFile} = specProgram(src);
  const triple = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'Quad');
  const decl = triple === undefined ? undefined : triple.getDeclarations()[0];
  const params = decl !== undefined && ts.isTypeAliasDeclaration(decl) ? decl.typeParameters : undefined;
  const first = params === undefined ? undefined : params[0];
  const viewed = first === undefined ? undefined : checker.getSymbolAtLocation(first.name);
  const {resolved} = referenceFor(src, 'type Quad<', 'Double<Value>');
  if (resolved === undefined || viewed === undefined) {
    return false;
  }
  return abstractReferenceEntry(ts, checker, resolved, ['Value'], undefined, viewed) === undefined;
}
// We want: a mapped key that shadows the outer parameter's name to stay
// blank, because `Value` inside `[Value in "a"]` is the key, a different
// declaration from Quad's Value, so the outer live value must not leak into
// it just because the two are spelled alike.
function testShadowingKeyIgnoresOuterValue() {
  const src = `type Double<Value> = [Value, Value];
  type Quad<Value> = {[Value in "a"]: Double<Value>};`;
  const {ts, checker, sourceFile, resolved, written} = referenceFor(src, 'type Quad<', 'Double<Value>');
  if (resolved === undefined) {
    return false;
  }
  const outer = outerScope(ts, checker, sourceFile, 'Quad', ['boolean']);
  const built = abstractReferenceEntry(ts, checker, resolved, written, outer);
  return built !== undefined && JSON.stringify(built.generic.args) === JSON.stringify(['']);
}
// We want: two outer parameters to feed the nested reference by identity,
// not by position or spelling, because Swap passes its second parameter
// first and each input must follow the parameter it names.
function testOuterValuesFollowTheirParameters() {
  const src = `type Pair<First, Second> = [First, Second];
  type Swap<First, Second> = Pair<Second, First>;`;
  const {ts, checker, sourceFile, resolved, written} = referenceFor(src, 'type Swap<', 'Pair<Second');
  if (resolved === undefined) {
    return false;
  }
  const outer = outerScope(ts, checker, sourceFile, 'Swap', ['1', '2']);
  const built = abstractReferenceEntry(ts, checker, resolved, written, outer);
  return built !== undefined && JSON.stringify(built.generic.args) === JSON.stringify(['2', '1']);
}
export const tests = [
  testShadowingKeyIgnoresOuterValue,
  testOuterValuesFollowTheirParameters,
  testUnboundParameterBlanksInput,
  testLiveOuterValueSubstitutes,
  testConcreteSpellingPassesThrough,
  testPlainAliasDeclines,
  testHeaderSpellsAlias,
  testHolderBehindLookThroughWins,
  testParameterHolderDeclines,
  testWrittenNodePrefillsLostArguments,
];
// We want: the written node to prefill what the evaluated type lost,
// because a mapped instantiation reports no type arguments while its
// syntax still spells them.
function testWrittenNodePrefillsLostArguments() {
  const src = `type PartialTodo = Partial<Todo>;\ninterface Todo { title: string; }`;
  const {ts, checker, sourceFile} = specProgram(src);
  const position = src.indexOf('Partial<Todo>');
  const node = sourceFile === undefined ? undefined : deepestNodeAtPosition(ts, sourceFile, position);
  const reference = node === undefined ? undefined : node.parent;
  if (reference === undefined || ts.isTypeReferenceNode(reference) === false) {
    return false;
  }
  const resolved = checker.getTypeFromTypeNode(reference);
  const holder = checker.getSymbolAtLocation(reference.typeName);
  const built = abstractReferenceEntry(ts, checker, resolved, [], undefined, holder, reference);
  return built !== undefined && JSON.stringify(built.generic.args) === JSON.stringify(['Todo']);
}
