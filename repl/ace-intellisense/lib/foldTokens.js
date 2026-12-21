import {foldRegions} from './foldRegions.js';
/** @import {HeaderToken} from './headerTokens.js' */
/** @import {FoldRegion} from './foldRegions.js' */
/**
 * @typedef {object} FoldBudget
 * @property {number} lines - The most lines the spelled type may take.
 * @property {number} width - The most characters one line may take.
 */
/**
 * Shrinks header tokens into a budget by folding along the type's shape
 * instead of cutting it after some characters, so a huge type still reads
 * as its outline and every fold says what it hides. Inner brackets fold
 * only on a line that is too wide, the deepest and longest of them first,
 * because the outer structure is what the reader recognizes. When the type
 * still takes too many lines or stays too wide, the outermost list keeps as
 * many leading items as fit and folds its tail. A fold token carries the key of its
 * region, and a key in `opened` never folds again: that is how a click on
 * a fold opens exactly that part while the rest stays small. The key of the
 * top level union tail is -1, because no bracket opens it.
 * @param {Array<HeaderToken>} tokens - The full header tokens.
 * @param {FoldBudget} budget - The space the result should fit in.
 * @param {Set<number>} opened - The fold keys the reader opened.
 * @returns {Array<HeaderToken>} The tokens with folds in place of hidden parts.
 * @example
 * // input: type Wide = {a: {b: 1; c: 2}; d: 3}
 * foldTokens(headerTokens(ts, checker, wideType, true), {lines: 3, width: 80}, new Set());
 * // returns the tokens of '{\n  a: { b: 1; c: 2; };\n  ...1 more member\n}'
 * @example
 * // input: type Wide = {a: {b: 1; c: 2}; d: 3}
 * foldTokens(headerTokens(ts, checker, wideType, true), {lines: 8, width: 16}, new Set());
 * // returns the tokens of '{\n  a: { ...2 members };\n  d: 3;\n}'
 */
export function foldTokens(tokens, budget, opened) {
  const {regions, rootSeparators} = foldRegions(tokens);
  /** @type {Map<number, FoldRegion>} */
  const byOpen = new Map();
  regions.forEach((region) => {
    byOpen.set(region.open, region);
  });
  /** @type {Map<number, number>} */
  const keeps = new Map();
  const itemCount = (region) => {
    const lastSeparator = region.separators[region.separators.length - 1];
    let tailStart = region.open + 1;
    if (lastSeparator !== undefined) {
      tailStart = lastSeparator + 1;
    }
    const tail = tokens.slice(tailStart, region.close).map((token) => token.text).join('');
    let count = region.separators.length;
    if (tail.trim() !== '') {
      count++;
    }
    return count;
  };
  const fold = (key, noun, hidden, more) => {
    let word = noun;
    if (hidden === 1) {
      word = noun.slice(0, -1);
    }
    let text = '...' + hidden + ' ' + word;
    if (more) {
      text = '...' + hidden + ' more ' + word;
    }
    return {text, fold: key};
  };
  const spellRange = (from, to, out) => {
    let index = from;
    while (index < to) {
      const keep = keeps.get(index);
      const region = byOpen.get(index);
      if (keep === undefined || region === undefined) {
        out.push(tokens[index]);
        index++;
        continue;
      }
      const openToken = tokens[index];
      out.push(openToken);
      if (keep > 0) {
        spellRange(index + 1, region.separators[keep - 1] + 1, out);
      }
      // The root object spells one member per line, so its tail fold takes
      // a line of its own as well.
      if (tokens[index + 1].text === '\n  ') {
        out.push({text: '\n  '});
      }
      const hidden = itemCount(region) - keep;
      const placeholder = fold(index, region.noun, hidden, keep > 0);
      if (keep === 0 && openToken.text.endsWith(' ')) {
        placeholder.text += ' ';
      }
      out.push(placeholder);
      out.push(tokens[region.close]);
      index = region.close + 1;
    }
  };
  const spell = () => {
    /** @type {Array<HeaderToken>} */
    const out = [];
    const rootKeep = keeps.get(-1);
    if (rootKeep === undefined) {
      spellRange(0, tokens.length, out);
      return out;
    }
    spellRange(0, rootSeparators[rootKeep - 1] + 1, out);
    out.push(fold(-1, 'members', rootSeparators.length + 1 - rootKeep, true));
    return out;
  };
  const shownLines = (shown) => {
    return shown.map((token) => token.text).join('').split('\n');
  };
  const textLength = (region) => {
    return tokens.slice(region.open, region.close + 1).map((token) => token.text).join('').length;
  };
  // Inner folds never change the line count, so the line a region sits on
  // stays the same while they apply, and only a region on a line that is
  // too wide is worth folding.
  const lineOf = (region) => {
    const before = tokens.slice(0, region.open).map((token) => token.text).join('');
    return before.split('\n').length - 1;
  };
  const last = tokens.length - 1;
  const outer = regions.find((region) => region.open === 0 && region.close === last);
  const candidates = regions.filter((region) => {
    return (
      region !== outer &&
      region.close - region.open > 2 &&
      !opened.has(region.open)
    );
  });
  candidates.sort((left, right) => {
    if (left.depth !== right.depth) {
      return right.depth - left.depth;
    }
    return textLength(right) - textLength(left);
  });
  let shown = spell();
  for (const region of candidates) {
    const line = shownLines(shown)[lineOf(region)];
    if (line.length > budget.width) {
      keeps.set(region.open, 0);
      shown = spell();
    }
  }
  // A list that spells one item per line only shortens by lines, while a
  // one line list like a union or a tuple only shortens by width.
  const multiLine = shownLines(shown).length > 1;
  const tailFits = (candidate) => {
    const lines = shownLines(candidate);
    if (multiLine) {
      return lines.length <= budget.lines;
    }
    return lines[0].length <= budget.width;
  };
  if (tailFits(shown)) {
    return shown;
  }
  // Only the outermost list is left: it keeps as many leading items as fit.
  let listKey = -1;
  let count = rootSeparators.length + 1;
  if (outer !== undefined) {
    listKey = outer.open;
    count = itemCount(outer);
  }
  if (opened.has(listKey)) {
    return shown;
  }
  for (let keep = count - 1; keep >= 1; keep--) {
    keeps.set(listKey, keep);
    shown = spell();
    if (tailFits(shown)) {
      return shown;
    }
  }
  return shown;
}
