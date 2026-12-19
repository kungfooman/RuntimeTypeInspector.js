import {expandedTypeString} from './expandedTypeString.js';
import {specProgram} from '../spec-program.js';
function expandedOfAlias(source, aliasName, preserveAlias) {
  const {ts, checker, sourceFile} = specProgram(source);
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = symbols.find(candidate => candidate.name === aliasName);
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  return expandedTypeString(ts, type, checker, preserveAlias, 0);
}
// We want: a chained alias union to flatten, because `y | 4` must hover as
// `1 | 2 | 3 | 4`, which is the whole point of the finegrained tooltip.
function testChainedUnionFlattens() {
  const src = `type x = 1 | 2;\ntype y = x | 3;\ntype z = y | 4;`;
  return expandedOfAlias(src, 'z', false) === '1 | 2 | 3 | 4';
}
// We want: number unions to sort numerically, because lexical sorting would
// print `1 | 10 | 2` for arithmetic results.
function testNumberUnionSortsNumerically() {
  const src = `type z = 10 | 2 | 1;`;
  return expandedOfAlias(src, 'z', false) === '1 | 2 | 10';
}
// We want: string unions to sort lexically, because numbers have no meaning
// for keyof style expansions like `"hai" | "hi" | "see"`.
function testStringUnionSortsLexically() {
  const src = `type hi = {hi: 1, hai: 2, see: 3};\ntype keysHi = keyof hi;`;
  return expandedOfAlias(src, 'keysHi', false) === '"hai" | "hi" | "see"';
}
// We want: the preserving mode to keep the alias, because Expanded B must
// show the shape the checker names, next to the stripped shape.
function testPreserveAliasKeepsName() {
  const src = `type A = {a: 1};\ntype I = A & {b: 2};`;
  return expandedOfAlias(src, 'I', true) === 'A & { b: 2; }';
}
// We want: the stripping mode to expand nested aliases too, because A must
// show the full shape even one level down.
function testStripExpandsNestedAlias() {
  const src = `type A = {a: 1};\ntype I = A & {b: 2};`;
  return expandedOfAlias(src, 'I', false) === '{ a: 1; } & { b: 2; }';
}
// We want: readonly arrays to keep their prefix, because isArrayType also
// matches them and the old order silently printed mutable arrays.
function testReadonlyArrayKeepsPrefix() {
  const src = `type A = {a: 1};\ntype T = ReadonlyArray<A>;`;
  return expandedOfAlias(src, 'T', false) === 'readonly { a: 1; }[]';
}
// We want: a boolean union to collapse, because `false | true` is the
// checker's storage shape while `boolean` is what every tool prints.
function testBooleanUnionCollapses() {
  const src = `interface Todo { completed: boolean; }\ntype only = Todo["completed"];`;
  return expandedOfAlias(src, 'only', false) === 'boolean';
}
// We want: a recursive alias to name its cycle, because Json reaches
// itself through Json[] and the old code expanded until the stack
// overflowed, while the preserving mode must print Json[] instead.
function testRecursiveAliasNamesCycle() {
  const src = `type Json = string | number | boolean | null | Json[] | {[key: string]: Json};`;
  const kept = expandedOfAlias(src, 'Json', true);
  if (kept !== 'Json[] | false | null | number | string | true | { [key: string]: Json; }') {
    return false;
  }
  const stripped = expandedOfAlias(src, 'Json', false);
  return stripped.includes('Json[]') && stripped.includes('null') && stripped.length < 5000;
}
// We want: an empty input to render empty, because missing positions must
// not throw inside the hover handler.
function testEmptyTypeRendersEmpty() {
  const {ts, checker} = specProgram(`type x = 1;`);
  return expandedTypeString(ts, undefined, checker, false, 0) === '';
}
// We want: a deferred generic alias to spell its definition exactly as
// TypeScript's InTypeAlias printing does, because `Add<N, 1>` over an
// unbound N cannot decide its condition, so the definition is the shape.
function testDeferredAliasSpellsItsDefinition() {
  const src = `type Add<A, B> = A extends number ? B : never;
  type AddOne<N> = Add<N, 1>;`;
  return expandedOfAlias(src, 'AddOne', false) === 'N extends number ? 1 : never';
}
// We want: the stripping mode to stop a recursive object member at the
// alias name, because spelling the definition of the printed type must
// not unroll the same alias again inside its own members.
function testStrippedRecursionStopsAtName() {
  const src = `type Json = string | number | boolean | null | Json[] | {[key: string]: Json};`;
  const stripped = expandedOfAlias(src, 'Json', false);
  return stripped === 'Json[] | false | null | number | string | true | { [key: string]: Json; }';
}
// We want: an expanded union element grouped before `[]`, because
// `number | string[]` would claim a string array next to a bare number.
function testUnionElementGroupsBeforeArray() {
  const src = 'type List = (string | number)[];';
  return expandedOfAlias(src, 'List', false) === '(number | string)[]';
}
// We want: a readonly array to group its element too, because the prefix
// and the grouping come from the same branch now.
function testReadonlyArrayGroupsElement() {
  const src = 'type List = readonly (string | number)[];';
  return expandedOfAlias(src, 'List', false) === 'readonly (number | string)[]';
}
// We want: an element kept by its alias name to stay bare, because the
// name is one word and `(Pair)[]` would only add noise; the stripping mode
// expands the same element and must group it.
function testNamedElementStaysBare() {
  const src = `type Pair = string | number;
  type List = Pair[];`;
  const kept = expandedOfAlias(src, 'List', true);
  const stripped = expandedOfAlias(src, 'List', false);
  return kept === 'Pair[]' && stripped === '(number | string)[]';
}
// We want: a function member of a union in parentheses, because
// `() => void | 1` reads as a function returning `void | 1`.
function testFunctionUnionMemberGroups() {
  const src = 'type Mixed = (() => void) | 1;';
  return expandedOfAlias(src, 'Mixed', false) === '(() => void) | 1';
}
const tests = [
  testUnionElementGroupsBeforeArray,
  testReadonlyArrayGroupsElement,
  testNamedElementStaysBare,
  testFunctionUnionMemberGroups,
  testDeferredAliasSpellsItsDefinition,
  testStrippedRecursionStopsAtName,
  testChainedUnionFlattens,
  testNumberUnionSortsNumerically,
  testStringUnionSortsLexically,
  testPreserveAliasKeepsName,
  testStripExpandsNestedAlias,
  testReadonlyArrayKeepsPrefix,
  testBooleanUnionCollapses,
  testRecursiveAliasNamesCycle,
  testEmptyTypeRendersEmpty,
];
export {tests};
