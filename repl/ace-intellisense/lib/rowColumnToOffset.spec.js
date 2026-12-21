import {rowColumnToOffset} from './rowColumnToOffset.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  return rowColumnToOffset('ab\nc', 5, 99) === 4;
}
// We want: the first line start to map to zero, because offsets begin there.
function testFirstPositionIsZero() {
  return rowColumnToOffset('ab\nc', 0, 0) === 0;
}
// We want: a mid file position to count the newline, because each passed
// line contributes its length plus one separator.
function testSecondLineStartCountsNewline() {
  return rowColumnToOffset('ab\nc', 1, 0) === 3;
}
// We want: columns past the line end to clamp, because the cursor can sit
// beyond short lines when moving vertically through the editor.
function testLongColumnClampsToLineEnd() {
  return rowColumnToOffset('ab\nc', 0, 99) === 2;
}
const tests = [
  testDocumentedExample,
  testFirstPositionIsZero,
  testSecondLineStartCountsNewline,
  testLongColumnClampsToLineEnd,
];
export {tests};
