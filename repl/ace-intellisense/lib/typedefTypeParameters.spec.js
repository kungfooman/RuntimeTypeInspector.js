import {typedefTypeParameters} from './typedefTypeParameters.js';
import {effectiveConstraintNode} from './effectiveConstraintNode.js';
import {specService} from '../spec-program.js';
// We want: a TypeScript generic to list its parameter, because inputs open
// from the same list that names the declaration.
function testTsGenericListsParam() {
  const src = `type Box<T> = T;`;
  const {ts, checker, sourceFile} = specService(src, 'example.ts');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'Box');
  const params = typedefTypeParameters(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]);
  return params !== undefined && params.length === 1 && params[0].getText() === 'T';
}
// We want: a TypeScript plain alias to list nothing, because with no
// parameters the dig stays on the resolved shape and offers no inputs.
function testTsPlainListsEmpty() {
  const src = `type X = 1 | 2;`;
  const {ts, checker, sourceFile} = specService(src, 'example.ts');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'X');
  const params = typedefTypeParameters(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]);
  return params !== undefined && params.length === 0;
}
// We want: a JSDoc generic to list its template parameter, because the
// template tag next to the typedef declares the inputs the alias binds.
function testJsdocGenericListsParam() {
  const src = `/** @template T\n * @typedef {T} Box */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'Box');
  const params = typedefTypeParameters(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]);
  return params !== undefined && params.length === 1 && params[0].getText() === 'T';
}
// We want: a JSDoc generic split over several template tags to list every
// parameter in tag order, because each tag adds one input and stopping at
// the first one truncates Flip<A, B> to Flip<A>, which the checker then
// rejects for missing an argument.
function testJsdocSplitTemplatesListEveryParam() {
  const src = `/**
   * @template A
   * @template B
   * @typedef {[B, A]} Flip
   */
  const keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = symbols.find((candidate) => candidate.name === 'Flip');
  const declaration = symbol === undefined ? undefined : symbol.getDeclarations()[0];
  const params = typedefTypeParameters(ts, declaration);
  const names = params === undefined ? undefined : params.map((param) => param.name.text);
  return JSON.stringify(names) === JSON.stringify(['A', 'B']);
}
// We want: the comma spelling of one template tag to list the same two
// parameters as the split spelling, because both declare Flip<A, B>.
function testJsdocCommaTemplateListsEveryParam() {
  const src = `/**
   * @template A, B
   * @typedef {[B, A]} Flip
   */
  const keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = symbols.find((candidate) => candidate.name === 'Flip');
  const declaration = symbol === undefined ? undefined : symbol.getDeclarations()[0];
  const params = typedefTypeParameters(ts, declaration);
  const names = params === undefined ? undefined : params.map((param) => param.name.text);
  return JSON.stringify(names) === JSON.stringify(['A', 'B']);
}
// We want: a JSDoc plain alias to list nothing, because without a template
// tag there are no inputs to fill even though the typedef itself is real.
function testJsdocPlainListsEmpty() {
  const src = `/** @typedef {1 | 2} X */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'X');
  const params = typedefTypeParameters(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]);
  return params !== undefined && params.length === 0;
}
// We want: a non typedef to resolve nothing, because interfaces keep their
// own declaration path and must not borrow the alias inputs.
function testNonTypedefResolvesUndefined() {
  const src = `interface Box<Item> { value: Item; }`;
  const {ts, checker, sourceFile} = specService(src, 'example.ts');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.Interface).find((candidate) => candidate.name === 'Box');
  return typedefTypeParameters(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]) === undefined;
}
// We want: a described, constrained template to keep its constraint node,
// because inputs prefill and check against it, and the description after
// the dash is prose that must not leak into the parameter.
function testJsdocConstraintSurvives() {
  const src = `/**
   * @template {string} Name - The greeted name
   * @typedef {\`hello \${Name}\`} Greet
   */
  const keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = symbols.find((candidate) => candidate.name === 'Greet');
  const declaration = symbol === undefined ? undefined : symbol.getDeclarations()[0];
  const params = typedefTypeParameters(ts, declaration) ?? [];
  const [name] = params;
  // JSDoc hangs the constraint on the template tag, so the effective lookup
  // is the only reader that finds it.
  const constraint = name === undefined ? undefined : effectiveConstraintNode(ts, name);
  return (
    params.length === 1 &&
    name.name.text === 'Name' &&
    constraint !== undefined &&
    constraint.getText() === 'string'
  );
}
export const tests = [
  testJsdocConstraintSurvives,
  testTsGenericListsParam,
  testTsPlainListsEmpty,
  testJsdocGenericListsParam,
  testJsdocSplitTemplatesListEveryParam,
  testJsdocCommaTemplateListsEveryParam,
  testJsdocPlainListsEmpty,
  testNonTypedefResolvesUndefined,
];
