import {completionDocHtml} from './completionDocHtml.js';
import {specService} from '../spec-program.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const {ts} = specService(`const a = 1;`);
  return completionDocHtml(ts, undefined) === '';
}
// We want: generics to escape exactly once, because the old inline version
// escaped the assembled line twice and printed `&amp;amp;`.
function testGenericsEscapeOnce() {
  const {ts} = specService(`const a = 1;`);
  const details = {displayParts: [{kind: 'text', text: 'Array<string>'}]};
  return completionDocHtml(ts, details).includes('Array&lt;string&gt;') && !completionDocHtml(ts, details).includes('&amp;amp;');
}
// We want: documentation newlines to become breaks, because doc comments
// are multiline and must wrap inside the tooltip.
function testDocumentationBreaks() {
  const {ts} = specService(`const a = 1;`);
  const details = {displayParts: [{kind: 'text', text: 'f'}], documentation: [{kind: 'text', text: 'line one\nline two'}]};
  return completionDocHtml(ts, details).includes('line one<br>line two');
}
// We want: tags to render with name and body, because JSDoc `@param`
// lines carry the useful call hints.
function testTagsRender() {
  const {ts} = specService(`const a = 1;`);
  const details = {displayParts: [{kind: 'text', text: 'f'}], tags: [{name: 'param', parameterName: 'a', text: 'the value'}]};
  const html = completionDocHtml(ts, details);
  return html.includes('@param') && html.includes('the value');
}
const tests = [
  testDocumentedExample,
  testGenericsEscapeOnce,
  testDocumentationBreaks,
  testTagsRender,
];
export {tests};
