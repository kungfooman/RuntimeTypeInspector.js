import {completionDocText} from './completionDocText.js';
import {specService} from '../spec-program.js';
// We want: no details to give no text, because ACE shows no doc popup for
// an empty text and a completion without details has nothing to explain.
function testNoDetailsNoText() {
  const {ts} = specService(`const a = 1;`);
  return completionDocText(ts, undefined) === '';
}
// We want: generics to stay exactly as written, because ACE writes the text
// with textContent and any escaping would show up as literal entities.
function testGenericsStayVerbatim() {
  const {ts} = specService(`const a = 1;`);
  const details = {displayParts: [{kind: 'text', text: 'Array<string>'}]};
  return completionDocText(ts, details) === 'Array<string>';
}
// We want: documentation lines to keep their line breaks under the display
// line, because doc comments are multiline and the tooltip keeps breaks.
function testDocumentationKeepsLines() {
  const {ts} = specService(`const a = 1;`);
  const details = {
    displayParts: [{kind: 'text', text: 'f'}],
    documentation: [{kind: 'text', text: 'line one\nline two'}],
  };
  return completionDocText(ts, details) === 'f\nline one\nline two';
}
// We want: tags to follow a blank line with name, parameter and body,
// because JSDoc `@param` lines carry the useful call hints and the blank
// line sets them apart from the prose.
function testTagsFollowBlankLine() {
  const {ts} = specService(`const a = 1;`);
  const details = {
    displayParts: [{kind: 'text', text: 'f'}],
    tags: [{name: 'param', parameterName: 'a', text: 'the value'}],
  };
  return completionDocText(ts, details) === 'f\n\n@param — a the value';
}
const tests = [
  testNoDetailsNoText,
  testGenericsStayVerbatim,
  testDocumentationKeepsLines,
  testTagsFollowBlankLine,
];
export {tests};
