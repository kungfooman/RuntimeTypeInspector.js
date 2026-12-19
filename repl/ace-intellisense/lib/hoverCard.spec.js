import {hoverCard} from './hoverCard.js';
import {specService} from '../spec-program.js';
/**
 * Builds the hover card model at the first occurrence of a marker.
 * @param {string} src - The demo source.
 * @param {string} marker - The text the mouse rests on, at its first character.
 * @param {string} [fileName] - The file name, which picks TS or JSDoc.
 * @returns {object} The card model, with the final tokens joined to text.
 */
function cardAt(src, marker, fileName = 'code.ts') {
  const {ts, services, checker, sourceFile} = specService(src, fileName);
  const offset = src.indexOf(marker);
  const info = services.getQuickInfoAtPosition(fileName, offset);
  const diagnostics = services.getSemanticDiagnostics(fileName);
  const model = hoverCard(ts, sourceFile, checker, info, offset, diagnostics);
  const finalText = model.finalTokens.map((token) => token.text).join('');
  return {...model, finalText};
}
const isTitleSource = `type IsTitle<Key> = Key extends string ? true : false;
const isTitle: IsTitle<string> = true;`;
// We want: a variable annotated with a conditional alias to show the
// evaluated true as Final Type and the written IsTitle<string> as Clicked
// Type, because the pair explains where the true comes from.
function testAnnotatedVariableShowsBothTypes() {
  const card = cardAt(isTitleSource, 'isTitle:');
  return (
    card.heading.kind === 'const' &&
    card.heading.name === 'isTitle' &&
    card.finalText === 'true' &&
    card.clicked === 'IsTitle<string>'
  );
}
// We want: the name of a written reference to evaluate that reference, so
// hovering IsTitle in IsTitle<string> shows true and not the alias body.
function testReferenceNameEvaluatesReference() {
  const card = cardAt(isTitleSource, 'IsTitle<string>');
  return card.finalText === 'true' && card.clicked === 'IsTitle<string>';
}
// We want: an alias declaration to show its shape once and no Clicked
// Type, because nothing written reads differently from the shape.
function testAliasDeclarationShowsNoClickedType() {
  const card = cardAt('type Double = [string, string];', 'Double');
  return card.finalText === '[string, string]' && card.clicked === undefined;
}
// We want: a written reference that spells exactly like the final type to
// show no Clicked Type, because an enum named Color evaluates to Color and
// the card would only repeat it.
function testSameSpellingShowsNoClickedType() {
  const src = `enum Color {
    Red,
    Green,
  }
  const color: Color = Color.Red;`;
  const card = cardAt(src, 'color:');
  return card.finalText === 'Color' && card.clicked === undefined;
}
// We want: a lone function to give up its box, so its parameter tokens sit
// directly in the card where a fold can reach them.
function testFunctionUnwrapsItsBox() {
  const src = 'function add(left: number, right: number): number { return left + right; }';
  const card = cardAt(src, 'add');
  const boxed = card.finalTokens.some((token) => token.parts !== undefined);
  return card.finalText === '(left: number, right: number) => number' && !boxed;
}
// We want: JSDoc description and tags to reach the card as separate fields,
// because the old hover never showed them.
function testDocsAndTagsArrive() {
  const src = `/**
   * Adds two numbers.
   * @param left - The first.
   */
  function add(left: number, right: number): number {
    return left + right;
  }`;
  const card = cardAt(src, 'add(');
  const [tag] = card.tags;
  return (
    card.docs === 'Adds two numbers.' &&
    card.tags.length === 1 &&
    tag.name === 'param' &&
    tag.text.startsWith('left')
  );
}
// We want: the problem under the mouse to arrive in the card, because the
// card replaces the separate error tooltip.
function testProblemArrives() {
  const card = cardAt('const wrong: number = "one";', 'wrong');
  const [problem] = card.problems;
  return card.problems.length === 1 && problem.code === 2322;
}
// We want: a spot without quick info to still carry its problems and no
// heading, so a squiggle off any name stays explainable.
function testNoInfoKeepsProblems() {
  const {ts, checker, sourceFile} = specService('const a = 1;', 'code.ts');
  const diagnostic = {start: 2, length: 1, code: 9999, messageText: 'Made up.'};
  const model = hoverCard(ts, sourceFile, checker, undefined, 2, [diagnostic]);
  return model.heading === undefined && model.problems.length === 1 && model.finalTokens.length === 0;
}
// We want: a JSDoc @type annotation to show the same pair as TypeScript,
// because JS files are first class in the editor.
function testJsdocAnnotationShowsBothTypes() {
  const src = `/** @template Key @typedef {Key extends string ? true : false} IsTitle */
/** @type {IsTitle<string>} */
const isTitle = true;`;
  const card = cardAt(src, 'isTitle =', 'code.js');
  return card.finalText === 'true' && card.clicked === 'IsTitle<string>';
}
// We want: the card to read the same wherever the mouse enters the name:
// the quick info also answers on the < just past Double in Double<string>,
// where no reference name sits, and that spot used to lose the Clicked Type.
function testEntryFromTheRightKeepsClickedType() {
  const src = `/**
 * @template Item
 * @typedef {[Item, Item]} Double
 */
/** @typedef {Double<string>} DoubleString */`;
  const fromLeft = cardAt(src, 'Double<string>', 'code.js');
  const fromRight = cardAt(src, '<string>', 'code.js');
  return (
    fromLeft.clicked === 'Double<string>' &&
    fromRight.clicked === 'Double<string>' &&
    fromRight.finalText === fromLeft.finalText
  );
}
export const tests = [
  testAnnotatedVariableShowsBothTypes,
  testReferenceNameEvaluatesReference,
  testAliasDeclarationShowsNoClickedType,
  testSameSpellingShowsNoClickedType,
  testFunctionUnwrapsItsBox,
  testDocsAndTagsArrive,
  testProblemArrives,
  testNoInfoKeepsProblems,
  testJsdocAnnotationShowsBothTypes,
  testEntryFromTheRightKeepsClickedType,
];
