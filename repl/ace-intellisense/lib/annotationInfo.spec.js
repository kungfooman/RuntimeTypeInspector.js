import {annotationInfo} from './annotationInfo.js';
import {specService} from '../spec-program.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const {ts} = specService(`const a = 1;`);
  const result = annotationInfo(ts, [], start => ({row: 0, column: start}));
  return result.annotations.length === 0 && result.spans.length === 0;
}
// We want: an error diagnostic to map to an error annotation, because the
// gutter marker style depends on the error versus warning split.
function testErrorMapsToError() {
  const {ts} = specService(`const a = 1;`);
  const diagnostics = [{start: 6, length: 1, messageText: 'boom', category: ts.DiagnosticCategory.Error}];
  const result = annotationInfo(ts, diagnostics, start => ({row: 0, column: start}));
  return result.annotations[0].type === 'error' && result.annotations[0].text === 'boom';
}
// We want: a warning diagnostic to map to a warning annotation, because
// suggestions must not paint red squiggles.
function testWarningMapsToWarning() {
  const {ts} = specService(`const a = 1;`);
  const diagnostics = [{start: 6, length: 1, messageText: 'hint', category: ts.DiagnosticCategory.Warning}];
  const result = annotationInfo(ts, diagnostics, start => ({row: 0, column: start}));
  return result.annotations[0].type === 'warning' && result.spans[0].startColumn === 6;
}
// We want: the span to cover the diagnostic length, because the hover
// lookup highlights exactly the underlined range.
function testSpanCoversLength() {
  const {ts} = specService(`const a = 1;`);
  const diagnostics = [{start: 6, length: 3, messageText: 'boom', category: ts.DiagnosticCategory.Error}];
  const result = annotationInfo(ts, diagnostics, start => ({row: 0, column: start}));
  return result.spans[0].endColumn === 9;
}
const tests = [
  testDocumentedExample,
  testErrorMapsToError,
  testWarningMapsToWarning,
  testSpanCoversLength,
];
export {tests};
