import {specProgram} from '../spec-program.js';
import {functionAfterOffset} from './functionAfterOffset.js';
/**
 * Finds the function after the first occurrence of a marker in a source.
 * @param {string} src - The source.
 * @param {string} marker - Text in front of which the comment goes.
 * @returns {object|undefined} The found node.
 */
function findAfter(src, marker) {
  const {ts, sourceFile} = specProgram(src, 'code.js');
  return functionAfterOffset(ts, sourceFile, src.indexOf(marker));
}
// We want: a function declaration below the offset, because that is the
// plain case the reader documents most.
function testFindsDeclaration() {
  const src = `const before = 1;
function add(a, b) {
  return a + b;
}`;
  const found = findAfter(src, 'function');
  return found !== undefined && found.name.text === 'add';
}
// We want: the arrow a const holds, because the comment sits on the
// statement while the parameters live on the arrow.
function testFindsArrowInConst() {
  const src = 'const half = (value) => value / 2;';
  const found = findAfter(src, 'const');
  return found !== undefined && found.parameters[0].name.text === 'value';
}
// We want: a method inside a class, because methods get doc comments at
// their own indentation.
function testFindsMethod() {
  const src = `class Box {
  scale(factor) {
    return factor;
  }
}`;
  const found = findAfter(src, 'scale');
  return found !== undefined && found.name.text === 'scale';
}
// We want: whitespace and blank lines between offset and code to be
// skipped, because the opener may sit a line above.
function testSkipsBlankLines() {
  const src = `

function later(x) {}`;
  const found = findAfter(src, '\n');
  return found !== undefined && found.name.text === 'later';
}
// We want: nothing for a non function, because a doc comment on a plain
// constant has no parameters to fill.
function testPlainConstGivesNothing() {
  return findAfter('const count = 1;', 'const') === undefined;
}
const tests = [
  testFindsDeclaration,
  testFindsArrowInConst,
  testFindsMethod,
  testSkipsBlankLines,
  testPlainConstGivesNothing,
];
export {tests};
