import {offsetUnderPointer} from './offsetUnderPointer.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  return offsetUnderPointer('ab\ncd', 1, 1) === 4;
}
// We want: the last character of a line to resolve, because the pointer
// still covers it and the token ending there must stay hoverable.
function testLastCharacterResolves() {
  return offsetUnderPointer('ab\ncd', 0, 1) === 1;
}
// We want: the column right after the line end to miss, because a pointer
// there floats over empty space and must not hover the last token.
function testLineEndMisses() {
  return offsetUnderPointer('ab\ncd', 0, 2) === undefined;
}
// We want: columns far right of a line to miss too, because the old caret
// clamp mapped them back onto the last token of the line.
function testFarRightMisses() {
  return offsetUnderPointer('ab\ncd', 1, 40) === undefined;
}
// We want: rows below the last line to miss, because the empty editor area
// under the code shows no character at all.
function testBelowLastLineMisses() {
  return offsetUnderPointer('ab\ncd', 2, 0) === undefined;
}
// We want: an empty line to miss at its first column, because it holds no
// character for the pointer to cover.
function testEmptyLineMisses() {
  return offsetUnderPointer('ab\n\ncd', 1, 0) === undefined;
}
const tests = [
  testDocumentedExample,
  testLastCharacterResolves,
  testLineEndMisses,
  testFarRightMisses,
  testBelowLastLineMisses,
  testEmptyLineMisses,
];
export {tests};
