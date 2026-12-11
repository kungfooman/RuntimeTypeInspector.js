import {resolveCodePath} from './resolveCodePath.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  return resolveCodePath('code-00.ts') === 'code/code-00.ts';
}
// We want: a missing query value to open the tour file, because a bare
// editor.html visit must show something useful.
function testMissingParamOpensTourFile() {
  return resolveCodePath(null) === 'code/code-02.ts';
}
// We want: a path with a slash to pass through, because hand built links
// may already point at the file in place.
function testSlashedPathPassesThrough() {
  return resolveCodePath('code/code-01.js') === 'code/code-01.js';
}
// We want: the spaced demo name to resolve too, because the picker lists it
// under its bare name.
function testSpacedNameResolves() {
  return resolveCodePath('ts test type programming.ts') === 'code/ts test type programming.ts';
}
const tests = [
  testDocumentedExample,
  testMissingParamOpensTourFile,
  testSlashedPathPassesThrough,
  testSpacedNameResolves,
];
export {tests};
