import ts from 'typescript';
import {syncedLanguageService} from './syncedLanguageService.js';
/**
 * Builds the slice of an ACE editor the service reads: its text and the
 * change event, with `type` standing in for a keystroke.
 * @param {string} text - The initial text.
 * @returns {object} The fake editor.
 */
function fakeEditor(text) {
  const handlers = [];
  return {
    text,
    getValue() {
      return this.text;
    },
    on(type, fn) {
      if (type === 'change') {
        handlers.push(fn);
      }
    },
    type(next) {
      this.text = next;
      handlers.forEach((fn) => fn());
    },
  };
}
const libFiles = {
  'lib.d.ts': '',
};
const compilerOptions = {
  lib: ['lib.d.ts'],
  allowJs: true,
};
// We want: text typed after the service was built to be what the service
// answers about, because the editor and the service must never disagree.
function testTypedTextReachesService() {
  const editor = fakeEditor('const first = 1;');
  const {services, files} = syncedLanguageService(ts, editor, libFiles, 'input.js', compilerOptions);
  const next = 'const first = 1;\nconst second = "two";';
  editor.type(next);
  const info = services.getQuickInfoAtPosition('input.js', next.indexOf('second'));
  const text = ts.displayPartsToString(info.displayParts);
  return files['input.js'] === next && text === 'const second: "two"';
}
// We want: two editors to keep apart, because each has its own service and
// the same name declared in both must not clash as a redeclaration.
function testEditorsKeepApart() {
  const left = fakeEditor('let shared = 1;');
  const right = fakeEditor('let shared = 2;');
  const leftSide = syncedLanguageService(ts, left, libFiles, 'input.js', compilerOptions);
  syncedLanguageService(ts, right, libFiles, 'output.js', compilerOptions);
  const diagnostics = leftSide.services.getSemanticDiagnostics('input.js');
  return diagnostics.length === 0;
}
const tests = [
  testTypedTextReachesService,
  testEditorsKeepApart,
];
export {tests};
