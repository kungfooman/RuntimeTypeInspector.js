import {specService} from '../spec-program.js';
import {docCommentTemplate} from './docCommentTemplate.js';
/**
 * Generates the comment for the code at the first occurrence of a marker.
 * @param {string} src - The JavaScript source without the opener.
 * @param {string} marker - The text the comment goes above.
 * @returns {{newText: string, caretOffset: number}|undefined} The template.
 */
function templateAt(src, marker) {
  const {ts, services, files, host} = specService(src, 'code.js');
  return docCommentTemplate(ts, services, files, host.versions, 'code.js', src.indexOf(marker));
}
// We want: the default typing the bracketed parameter and the usage typing
// the other, plus a number return, because a + b is a number once b is.
function testTypesParametersAndReturn() {
  const src = `function add(a = 0, b) {
  return a + b;
}`;
  const {newText} = templateAt(src, 'function');
  const lines = newText.split('\n');
  return (
    lines.includes(' * @param {number} [a] - The a.') &&
    lines.includes(' * @param {number} b - The b.') &&
    lines.includes(' * @returns {number} The result.')
  );
}
// We want: no returns line for a function returning nothing, because a
// void return has nothing to document.
function testVoidGetsNoReturns() {
  const src = `function store(value = 1) {
  globalThis.kept = value;
}`;
  const {newText} = templateAt(src, 'function');
  return !newText.includes('@returns');
}
// We want: a parameter with nothing to infer from to stay any, so the
// comment never claims a type the code does not show.
function testUnusedParameterStaysAny() {
  const src = 'function ignore(value) {}';
  const {newText} = templateAt(src, 'function');
  return newText.includes('@param {any} value - The value.');
}
// We want: method lines indented like the method, because the comment sits
// inside the class body.
function testMethodKeepsIndentation() {
  const src = `class Box {
  scale(factor) {
    return factor * 2;
  }
}`;
  const {newText} = templateAt(src, 'scale');
  return (
    newText.includes('\n   * @param {number} factor - The factor.') &&
    newText.includes('\n   * @returns {number} The result.\n   */')
  );
}
// We want: nothing for code that is no function, because TypeScript only
// offers a one line opener there that would glue onto the code, so Enter
// stays a line break.
function testNonFunctionGivesNothing() {
  return (
    templateAt('globalThis.x = 1;', 'globalThis') === undefined &&
    templateAt('const count = 1;', 'const') === undefined
  );
}
const tests = [
  testTypesParametersAndReturn,
  testVoidGetsNoReturns,
  testUnusedParameterStaysAny,
  testMethodKeepsIndentation,
  testNonFunctionGivesNothing,
];
export {tests};
