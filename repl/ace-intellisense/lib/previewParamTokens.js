/**
 * @typedef {object} PreviewToken
 * @property {string} text - The rendered text.
 * @property {number} [param] - The parameter index when clickable.
 */
/**
 * Splits a generic declaration preview into clickable parameter tokens,
 * because `type Pick<T, K extends keyof T>` should link every `T` and `K`
 * to the bound argument instead of showing one dead string: identifiers
 * bound to a tracked parameter become links and everything else stays plain
 * text, so `Pick`, `keyof` and the mapped `P` never pretend to dig
 * somewhere. Symbol identity decides, never name matching, so shadowing
 * cannot lie, and long library declarations still cap at eight lines.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Declaration} decl - The previewed declaration.
 * @param {Array<import('typescript').Symbol|undefined>} symbols - One handle per parameter.
 * @param {number} [maxLines] - The kept preview lines.
 * @returns {Array<PreviewToken>} One token per text part.
 * @example
 * previewParamTokens(ts, checker, pickDecl, [tSymbol, kSymbol]); // returns linked tokens
 */
export function previewParamTokens(ts, checker, decl, symbols, maxLines = 8) {
  const full = decl.getText();
  const base = decl.getStart();
  /** @type {Array<{start: number, end: number, param: number}>} */
  const hits = [];
  const visit = (node) => {
    if (ts.isIdentifier(node)) {
      const found = checker.getSymbolAtLocation(node);
      if (found !== undefined) {
        const param = symbols.indexOf(found);
        if (param !== -1) {
          hits.push({start: node.getStart() - base, end: node.end - base, param});
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(decl);
  hits.sort((left, right) => left.start - right.start);
  /** @type {Array<PreviewToken>} */
  const tokens = [];
  let cursor = 0;
  hits.forEach((hit) => {
    if (hit.start > cursor) {
      tokens.push({text: full.slice(cursor, hit.start)});
    }
    tokens.push({text: full.slice(hit.start, hit.end), param: hit.param});
    cursor = hit.end;
  });
  if (cursor < full.length) {
    tokens.push({text: full.slice(cursor)});
  }
  /** @type {Array<PreviewToken>} */
  const shown = [];
  let lines = 1;
  for (const token of tokens) {
    let over = false;
    const parts = token.text.split('\n');
    let text = '';
    for (let index = 0; index < parts.length; index++) {
      if (index > 0) {
        lines += 1;
        if (lines > maxLines) {
          over = true;
          break;
        }
        text += '\n';
      }
      text += parts[index];
    }
    if (text !== '') {
      if (token.param === undefined) {
        shown.push({text});
      } else {
        shown.push({text, param: token.param});
      }
    }
    if (over) {
      break;
    }
  }
  return shown;
}
