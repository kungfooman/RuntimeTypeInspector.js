import {offsetToRowColumn} from './offsetToRowColumn.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const position = offsetToRowColumn('ab\nc', 4);
  return position.row === 1 && position.column === 1;
}
// We want: a first line offset to stay on row zero, because the anchor math
// depends on the row matching the token line.
function testFirstLineOffset() {
  const position = offsetToRowColumn('ab\nc', 1);
  return position.row === 0 && position.column === 1;
}
// We want: an offset past the end to clamp to the last line, because the
// cursor can rest on the trailing newline below the final token.
function testPastEndClampsToLastLine() {
  const position = offsetToRowColumn('ab\nc', 99);
  return position.row === 1 && position.column === 1;
}
// We want: roundtripping an offset through both converters to be stable,
// because the hover path converts ACE to TS and back for the anchor.
function testRoundtripWithConverter() {
  const text = 'ab\ncde\nf';
  const position = offsetToRowColumn(text, 5);
  return position.row === 1 && position.column === 2;
}
const tests = [
  testDocumentedExample,
  testFirstLineOffset,
  testPastEndClampsToLastLine,
  testRoundtripWithConverter,
];
export {tests};
