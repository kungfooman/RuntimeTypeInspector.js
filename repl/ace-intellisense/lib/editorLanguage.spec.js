import {editorLanguage} from './editorLanguage.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const actual = editorLanguage('code/code-03.ts');
  const expected = {exampleFile: 'example.ts', aceMode: 'ace/mode/typescript'};
  return JSON.stringify(actual) === JSON.stringify(expected);
}
// We want: a plain JavaScript demo to keep the vendored mode, because the
// stock TypeScript highlighter would mistint JSDoc type expressions.
function testJavaScriptKeepsVendoredMode() {
  const actual = editorLanguage('code/code-01.js');
  const expected = {exampleFile: 'example.js', aceMode: 'ace/mode/javascript'};
  return JSON.stringify(actual) === JSON.stringify(expected);
}
// We want: the spaced demo name to land in TypeScript mode, because its
// extension is what decides, never the spaces in its stem.
function testSpacedNameUsesExtension() {
  const actual = editorLanguage('code/ts test type programming.ts');
  return actual.exampleFile === 'example.ts' && actual.aceMode === 'ace/mode/typescript';
}
const tests = [
  testDocumentedExample,
  testJavaScriptKeepsVendoredMode,
  testSpacedNameUsesExtension,
];
export {tests};
