import {annotatedReference} from './annotatedReference.js';
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {headerTokens} from './headerTokens.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {problemsAtOffset} from './problemsAtOffset.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
/** @import {HeaderToken} from './headerTokens.js' */
/** @import {OffsetProblem} from './problemsAtOffset.js' */
/**
 * @typedef {object} HoverHeading
 * @property {string} kind - The quick info kind, like const, parameter or type.
 * @property {string} name - The hovered name as written.
 */
/**
 * @typedef {object} HoverTag
 * @property {string} name - The JSDoc tag name without the at sign.
 * @property {string} text - The tag text.
 */
/**
 * @typedef {object} HoverCardModel
 * @property {HoverHeading|undefined} heading - What is hovered, if quick info names it.
 * @property {Array<HeaderToken>} finalTokens - The evaluated type, in dig header tokens.
 * @property {string|undefined} clicked - The written type, only when it reads differently.
 * @property {string} docs - The JSDoc description.
 * @property {Array<HoverTag>} tags - The JSDoc tags.
 * @property {Array<OffsetProblem>} problems - The diagnostics under the mouse.
 */
/**
 * Builds what the hover card shows, in the words of the dig panel: the
 * Final Type is the evaluated type, spelled as the same clickable tokens the
 * dig header uses, and the Clicked Type is what the user wrote, shown only
 * when it reads differently, so `IsTitle<string>` explains `true` while
 * `[string, string]` is never repeated. A lone function box gives up its
 * box, so its parameter list can fold like any other list. Documentation
 * and the diagnostics under the mouse travel along, which makes one card
 * replace the separate error tooltip.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The parsed editor file.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').QuickInfo|undefined} info - The quick info at the offset.
 * @param {number} offset - The character offset under the mouse, which only
 * places problems when no quick info names the spot.
 * @param {ReadonlyArray<import('typescript').Diagnostic>} diagnostics - The file diagnostics.
 * @returns {HoverCardModel} The card content, free of any markup.
 * @example
 * // input: type IsTitle<Key> = Key extends string ? true : false;
 * // input: const isTitle: IsTitle<string> = true;
 * hoverCard(ts, sourceFile, checker, info, offsetOfIsTitle, []);
 * // returns {heading: {kind: 'const', name: 'isTitle'}, finalTokens: [{text: 'true', ...}],
 * //   clicked: 'IsTitle<string>', docs: '', tags: [], problems: []}
 */
export function hoverCard(ts, sourceFile, checker, info, offset, diagnostics) {
  if (info === undefined) {
    const problems = problemsAtOffset(ts, diagnostics, offset);
    return {heading: undefined, finalTokens: [], clicked: undefined, docs: '', tags: [], problems};
  }
  // The card reads the hovered name from its first character, because the
  // quick info also answers just past the name: entering `Double<string>`
  // from the right lands on the `<` first, where no reference name sits,
  // and the card stays open for the whole name once it shows.
  const {start, length} = info.textSpan;
  const problems = problemsAtOffset(ts, diagnostics, start);
  const name = sourceFile.text.slice(start, start + length);
  const heading = {kind: info.kind, name};
  // On the name of a written reference like `IsTitle<string>`, the final
  // type is what that reference evaluates to, not the alias body it names.
  const named = typeReferenceAtName(ts, sourceFile, start);
  let type = hoverTypeAtPosition(ts, sourceFile, checker, start);
  let reference = named;
  if (named === undefined) {
    const node = deepestNodeAtPosition(ts, sourceFile, start);
    let symbol;
    if (node !== undefined) {
      symbol = checker.getSymbolAtLocation(node);
    }
    reference = annotatedReference(ts, checker, symbol, type);
  } else {
    type = checker.getTypeFromTypeNode(named);
  }
  /** @type {Array<HeaderToken>} */
  let finalTokens = [];
  if (type !== undefined) {
    finalTokens = headerTokens(ts, checker, type, true);
  }
  const [lone] = finalTokens;
  if (finalTokens.length === 1 && lone.parts !== undefined) {
    finalTokens = lone.parts;
  }
  const finalText = finalTokens.map((token) => token.text).join('');
  let clicked;
  if (reference !== undefined) {
    const [written] = reference.getText().split('\n');
    if (written !== finalText) {
      clicked = written;
    }
  }
  const docs = ts.displayPartsToString(info.documentation ?? []);
  const tags = (info.tags ?? []).map((tag) => {
    return {name: tag.name, text: ts.displayPartsToString(tag.text ?? [])};
  });
  return {heading, finalTokens, clicked, docs, tags, problems};
}
