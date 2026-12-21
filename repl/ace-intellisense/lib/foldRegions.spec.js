import {foldRegions} from './foldRegions.js';
import {headerTokens} from './headerTokens.js';
import {specProgram} from '../spec-program.js';
/**
 * Builds the root header tokens of the alias declared first in the source.
 * @param {string} src - The demo source.
 * @returns {Array<object>} The header tokens.
 */
function aliasTokens(src) {
  const {ts, checker, sourceFile} = specProgram(src);
  const [statement] = sourceFile.statements;
  const type = checker.getTypeAtLocation(statement.name);
  return headerTokens(ts, checker, type, true);
}
// We want: a tuple to be one region of elements with one separator per
// comma, because that is what a fold counts and hides.
function testTupleIsOneRegion() {
  const tokens = aliasTokens('type Pair = [string, number, boolean];');
  const {regions, rootSeparators} = foldRegions(tokens);
  const [region] = regions;
  return (
    regions.length === 1 &&
    region.noun === 'elements' &&
    region.open === 0 &&
    region.close === tokens.length - 1 &&
    region.separators.length === 2 &&
    rootSeparators.length === 0
  );
}
// We want: the commas of a nested tuple to belong to the tuple, not to the
// object around it, so the object counts its own members only.
function testNestedCommasStayNested() {
  const src = `type Holder = {
    pair: [string, number];
    name: string;
  };`;
  const tokens = aliasTokens(src);
  const {regions} = foldRegions(tokens);
  const object = regions.find((region) => region.noun === 'members');
  const tuple = regions.find((region) => region.noun === 'elements');
  return (
    object.separators.length === 2 &&
    tuple.separators.length === 1 &&
    tuple.depth === 1 &&
    object.depth === 0
  );
}
// We want: a method's parameter list to be a region of params inside the
// object, so the object still closes at its own brace.
function testMethodParamsAreRegion() {
  const src = `type Holder = {
    run(first: string, second: number): void;
  };`;
  const tokens = aliasTokens(src);
  const {regions} = foldRegions(tokens);
  const params = regions.find((region) => region.noun === 'params');
  const object = regions.find((region) => region.noun === 'members');
  return (
    params !== undefined &&
    params.separators.length === 1 &&
    object.close === tokens.length - 1
  );
}
// We want: grouping parens like `(string | number)[]` to be no region,
// because they hold one type and no list to count.
function testGroupingParensAreNoRegion() {
  const tokens = aliasTokens('type List = (string | number)[];');
  const {regions} = foldRegions(tokens);
  return regions.length === 0;
}
// We want: the `|` of a top level union to count as root separators,
// because the union tail folds when nothing else is left.
function testRootUnionSeparators() {
  const tokens = aliasTokens('type Letter = "a" | "b" | "c";');
  const {regions, rootSeparators} = foldRegions(tokens);
  return regions.length === 0 && rootSeparators.length === 2;
}
// We want: a linked token to be an atom whatever brackets its text holds,
// because the string literal "{" would otherwise open a region that never
// closes and swallow every bracket after it.
function testLinkedTokenIsAtom() {
  const tokens = aliasTokens('type Pair = ["{", string];');
  const {regions} = foldRegions(tokens);
  const [region] = regions;
  return regions.length === 1 && region.noun === 'elements' && region.separators.length === 1;
}
export const tests = [
  testTupleIsOneRegion,
  testNestedCommasStayNested,
  testMethodParamsAreRegion,
  testGroupingParensAreNoRegion,
  testRootUnionSeparators,
  testLinkedTokenIsAtom,
];
