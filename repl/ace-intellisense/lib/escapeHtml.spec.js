import {escapeHtml} from './escapeHtml.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  return escapeHtml('<T> & "q"') === '&lt;T&gt; &amp; &quot;q&quot;';
}
// We want: single quotes to escape, because generic defaults render them.
function testSingleQuoteEscapes() {
  return escapeHtml("it's") === 'it&#039;s';
}
// We want: plain text to pass through untouched, because most doc lines
// carry no markup and must not gain entities.
function testPlainTextPassesThrough() {
  return escapeHtml('hello words') === 'hello words';
}
const tests = [
  testDocumentedExample,
  testSingleQuoteEscapes,
  testPlainTextPassesThrough,
];
export {tests};
