import {previewSymbol} from './previewSymbol.js';
import {specProgram, specService} from '../spec-program.js';
function aliasInScope(checker, sourceFile, ts, name) {
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  return symbols.find((candidate) => candidate.name === name);
}
// We want: the look-through alias to win the preview, because digging
// PartialTodo specializes Partial's inputs behind the user's own alias,
// so the preview must show the clicked line instead of lib.es5.d.ts.
function testLookThroughAliasWinsPreview() {
  const src = `interface Todo { title: string; }\ntype PartialTodo = Partial<Todo>;`;
  const {ts, checker, sourceFile} = specProgram(src);
  const viewed = aliasInScope(checker, sourceFile, ts, 'PartialTodo');
  const holder = aliasInScope(checker, sourceFile, ts, 'Partial');
  const picked = previewSymbol(ts, viewed, holder);
  return picked !== undefined && picked.name === 'PartialTodo';
}
// We want: a holder with its own parameters to keep its preview, because
// the inputs specialize the holder itself and the lib line is where those
// parameters are declared.
function testHolderWithParamsKeepsPreview() {
  const src = `type Double<Value> = [Value, Value];\ndeclare const d: Double<string>;`;
  const {ts, checker, sourceFile} = specProgram(src);
  const viewed = aliasInScope(checker, sourceFile, ts, 'Double');
  const picked = previewSymbol(ts, viewed, viewed);
  return picked !== undefined && picked.name === 'Double';
}
// We want: a missing viewed symbol to keep the holder, because hovering a
// lib reference names nothing in the user file to preview instead.
function testMissingViewedKeepsHolder() {
  const src = `type PartialTodo = Partial<{ title: string; }>;`;
  const {ts, checker, sourceFile} = specProgram(src);
  const holder = aliasInScope(checker, sourceFile, ts, 'Partial');
  return previewSymbol(ts, undefined, holder) === holder;
}
// We want: a type parameter at the cursor to keep the holder, because the
// parameter declares no previewable line and the holder preview is what
// explains the enclosing view.
function testParameterViewedKeepsHolder() {
  const src = `type Double<Value> = [Value, Value];\ntype Triple<Value> = [Value, ...Double<Value>];`;
  const {ts, checker, sourceFile} = specProgram(src);
  const triple = aliasInScope(checker, sourceFile, ts, 'Triple');
  const decl = triple === undefined ? undefined : triple.getDeclarations()[0];
  const params = decl !== undefined && ts.isTypeAliasDeclaration(decl) ? decl.typeParameters : undefined;
  const first = params === undefined ? undefined : params[0];
  const viewed = first === undefined ? undefined : checker.getSymbolAtLocation(first.name);
  const picked = previewSymbol(ts, viewed, triple);
  return picked === triple;
}
// We want: a JSDoc look-through alias to win the preview too, because the
// typedef without a template is plain the same way a parameterless alias is.
function testJsdocLookThroughWinsPreview() {
  const src = `/** @template T\n * @typedef {T} Box */\n/** @typedef {Box<6>} Boxed */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const viewed = aliasInScope(checker, sourceFile, ts, 'Boxed');
  const holder = aliasInScope(checker, sourceFile, ts, 'Box');
  const picked = previewSymbol(ts, viewed, holder);
  return picked !== undefined && picked.name === 'Boxed';
}
const tests = [testLookThroughAliasWinsPreview, testHolderWithParamsKeepsPreview, testMissingViewedKeepsHolder, testParameterViewedKeepsHolder, testJsdocLookThroughWinsPreview];
export {tests};
