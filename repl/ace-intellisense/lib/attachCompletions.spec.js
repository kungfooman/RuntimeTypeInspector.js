import {createFakeAce} from '../editorDig.spec.js';
import {specService} from '../spec-program.js';
import {attachCompletions} from './attachCompletions.js';
/**
 * Asks an attached completer for the list at the end of a source, the way
 * ACE calls it while typing the given prefix.
 * @param {string} src - The editor text, the cursor sits at its end.
 * @param {string} prefix - The identifier part typed so far.
 * @param {Function} [isEnabled] - The optional code check.
 * @returns {{editor: object, values: Array<string>}} The editor and offered values.
 */
function completeAtEnd(src, prefix, isEnabled) {
  const editor = createFakeAce().edit();
  editor.setValue(src);
  const {ts, services, files} = specService(src, 'code.ts');
  attachCompletions(editor, {ts, services, fileName: 'code.ts', files, isEnabled});
  const lines = src.split('\n');
  const pos = {row: lines.length - 1, column: lines[lines.length - 1].length};
  let values;
  editor.completers[0].getCompletions(editor, editor.session, pos, prefix, (error, list) => {
    values = list.map((entry) => entry.value);
  });
  return {editor, values};
}
// We want: the editor's only completer to offer the checker's names for the
// typed prefix, because ACE's word list would offer any word in the file.
function testOffersCheckerNames() {
  const src = `const helloWorld = 1;
const other = 2;
hel`;
  const {editor, values} = completeAtEnd(src, 'hel');
  return (
    editor.completers.length === 1 &&
    values.includes('helloWorld') &&
    !values.includes('other')
  );
}
// We want: a disabled editor to offer nothing, because names suggested into
// JSON output would be noise.
function testDisabledOffersNothing() {
  const src = `const helloWorld = 1;
hel`;
  const {values} = completeAtEnd(src, 'hel', () => false);
  return values.length === 0;
}
const tests = [
  testOffersCheckerNames,
  testDisabledOffersNothing,
];
export {tests};
