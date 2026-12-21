import {foldTokens} from './foldTokens.js';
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
/**
 * Joins tokens into the text the card shows.
 * @param {Array<object>} tokens - The tokens.
 * @returns {string} The spelled text.
 */
function spelled(tokens) {
  return tokens.map((token) => token.text).join('');
}
const roomy = {lines: 100, width: 1000};
const wideSource = `type Wide = {
  inner: {
    first: string;
    second: number;
  };
  last: boolean;
};`;
// We want: a type that fits to come back unchanged, because folds only
// pay for themselves when space runs out.
function testFittingTypeStaysWhole() {
  const tokens = aliasTokens(wideSource);
  const shown = foldTokens(tokens, roomy, new Set());
  return spelled(shown) === spelled(tokens);
}
// We want: the inner object on a too wide line to fold into a count of its
// members while the outer shape stays readable.
function testWideLineFoldsInnerRegion() {
  const tokens = aliasTokens(wideSource);
  const shown = foldTokens(tokens, {lines: 100, width: 20}, new Set());
  const folds = shown.filter((token) => token.fold !== undefined);
  const text = spelled(shown);
  return (
    folds.length === 1 &&
    text.includes('inner: { ...2 members }') &&
    text.includes('last: boolean')
  );
}
// We want: too many lines to fold the tail of the outermost list with the
// number of hidden members, keeping the leading ones.
function testTallTypeFoldsTail() {
  const src = `type Tall = {
    a: 1;
    b: 2;
    c: 3;
    d: 4;
    e: 5;
  };`;
  const tokens = aliasTokens(src);
  const shown = foldTokens(tokens, {lines: 5, width: 80}, new Set());
  const text = spelled(shown);
  const lines = text.split('\n');
  return (
    lines.length === 5 &&
    text.includes('a: 1;') &&
    text.includes('b: 2;') &&
    text.includes('...3 more members')
  );
}
// We want: an opened fold key to stay open even when it busts the budget,
// because the reader asked for exactly that part.
function testOpenedRegionStaysOpen() {
  const tokens = aliasTokens(wideSource);
  const narrow = {lines: 100, width: 20};
  const folded = foldTokens(tokens, narrow, new Set());
  const [fold] = folded.filter((token) => token.fold !== undefined);
  const opened = foldTokens(tokens, narrow, new Set([fold.fold]));
  return spelled(opened) === spelled(tokens);
}
// We want: a long top level union to fold its tail under key -1, because
// no bracket opens it.
function testRootUnionTailFolds() {
  const src = 'type Letter = "a" | "b" | "c" | "d" | "e" | "f";';
  const tokens = aliasTokens(src);
  const shown = foldTokens(tokens, {lines: 1, width: 20}, new Set());
  const last = shown[shown.length - 1];
  return last.fold === -1 && last.text.startsWith('...') && last.text.endsWith('more members');
}
// We want: one hidden item to read in the singular.
function testOneHiddenItemIsSingular() {
  const src = `type Pair = {
    a: 1;
    b: 2;
  };`;
  const tokens = aliasTokens(src);
  const shown = foldTokens(tokens, {lines: 3, width: 80}, new Set());
  return spelled(shown).includes('...1 more member\n');
}
export const tests = [
  testFittingTypeStaysWhole,
  testWideLineFoldsInnerRegion,
  testTallTypeFoldsTail,
  testOpenedRegionStaysOpen,
  testRootUnionTailFolds,
  testOneHiddenItemIsSingular,
];
