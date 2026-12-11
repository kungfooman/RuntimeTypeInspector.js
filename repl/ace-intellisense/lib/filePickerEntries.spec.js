import {filePickerEntries} from './filePickerEntries.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const actual = filePickerEntries(['code-00.ts'], 'code-00.ts', null);
  const expected = [{name: 'code-00.ts', href: 'editor.html?code=code-00.ts', active: true}];
  return JSON.stringify(actual) === JSON.stringify(expected);
}
// We want: the open file flagged and the rest quiet, because the picker
// must show where the reader stands.
function testOnlyOpenFileIsActive() {
  const actual = filePickerEntries(['code-00.ts', 'code-01.js'], 'code-01.js', null);
  return actual[0].active === false && actual[1].active === true;
}
// We want: the custom compiler choice to survive a file switch, because
// losing `ts` would silently drop the reader back onto the bundled build.
function testTsParamSurvivesInHref() {
  const actual = filePickerEntries(['code-00.ts'], 'code-01.js', 'http://127.0.0.1:8000/x/typescript.js');
  const params = new URLSearchParams(actual[0].href.split('?')[1]);
  return params.get('ts') === 'http://127.0.0.1:8000/x/typescript.js' && params.get('code') === 'code-00.ts';
}
// We want: a full path query value to still mark its file, because hand
// built links may carry the directory already.
function testFullPathParamMarksBareFile() {
  const actual = filePickerEntries(['code-00.ts'], 'code/code-00.ts', null);
  return actual[0].active === true;
}
// We want: a missing code value to mark the tour file, because a bare
// editor.html visit opens it.
function testMissingParamMarksTourFile() {
  const actual = filePickerEntries(['code-00.ts', 'code-02.ts'], null, null);
  return actual[0].active === false && actual[1].active === true;
}
const tests = [
  testDocumentedExample,
  testOnlyOpenFileIsActive,
  testTsParamSurvivesInHref,
  testFullPathParamMarksBareFile,
  testMissingParamMarksTourFile,
];
export {tests};
