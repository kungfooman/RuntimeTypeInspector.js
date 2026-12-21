import {specService} from '../spec-program.js';
import {attachDocComments} from './attachDocComments.js';
/**
 * Builds a fake ACE editor over a text with the caret at an offset, whose
 * document converts offsets and applies replacements like ACE does.
 * @param {string} text - The editor text.
 * @param {number} caretOffset - The caret offset.
 * @returns {object} The fake editor.
 */
function textEditor(text, caretOffset) {
  const editor = {
    value: text,
    caret: caretOffset,
    registered: [],
    getValue() {
      return editor.value;
    },
    commands: {
      addCommand(command) {
        editor.registered.push(command);
      },
    },
  };
  const doc = {
    positionToIndex({row, column}) {
      const lines = editor.value.split('\n');
      let index = column;
      for (let i = 0; i < row; i++) {
        index += lines[i].length + 1;
      }
      return index;
    },
    indexToPosition(index) {
      const before = editor.value.slice(0, index).split('\n');
      return {row: before.length - 1, column: before[before.length - 1].length};
    },
  };
  editor.selection = {
    getCursor() {
      return doc.indexToPosition(editor.caret);
    },
    moveTo(row, column) {
      editor.caret = doc.positionToIndex({row, column});
    },
  };
  editor.session = {
    getDocument() {
      return doc;
    },
    replace({start, end}, newText) {
      const from = doc.positionToIndex(start);
      const to = doc.positionToIndex(end);
      editor.value = editor.value.slice(0, from) + newText + editor.value.slice(to);
    },
  };
  return editor;
}
/**
 * Presses Enter right after the first opener in a source.
 * @param {string} src - The editor text holding one opener.
 * @param {Function} [isEnabled] - The optional code check.
 * @returns {{handled: boolean, editor: object}} Whether Enter was taken, plus the editor.
 */
function enterAfterOpener(src, isEnabled) {
  const editor = textEditor(src, src.indexOf('/**') + 3);
  const {ts, services, files, host} = specService(src, 'code.js');
  const {versions} = host;
  attachDocComments(editor, {ts, services, fileName: 'code.js', files, versions, isEnabled});
  const handled = editor.registered[0].exec(editor);
  return {handled, editor};
}
// We want: Enter after the opener to write typed params and returns, since
// the default value and the addition tell the checker both are numbers.
function testEnterWritesTypedComment() {
  const src = `/**
function add(a = 0, b) {
  return a + b;
}`;
  const {handled, editor} = enterAfterOpener(src);
  const expected = `/**
 * 
 * @param {number} [a] - The a.
 * @param {number} b - The b.
 * @returns {number} The result.
 */
function add(a = 0, b) {
  return a + b;
}`;
  return handled === true && editor.value === expected;
}
// We want: the caret on the empty description line, because the reader
// types the summary next.
function testCaretLandsOnDescription() {
  const src = `/**
function add(a = 0, b) {
  return a + b;
}`;
  const {editor} = enterAfterOpener(src);
  return editor.caret === '/**\n * '.length;
}
// We want: Enter elsewhere declined untouched, so ACE inserts a plain line
// break as usual.
function testEnterElsewhereDeclines() {
  const src = `const a = 1; /**
function add(a, b) {}`;
  const {handled, editor} = enterAfterOpener(src);
  return handled === false && editor.value === src;
}
// We want: a disabled editor to decline, because a doc comment in JSON
// output is noise.
function testDisabledDeclines() {
  const src = `/**
function add(a, b) {}`;
  const {handled, editor} = enterAfterOpener(src, () => false);
  return handled === false && editor.value === src;
}
// We want: the service to read the editor text again afterwards, because
// the swap used for generating must not leak into later questions.
function testServiceTextRestored() {
  const src = `/**
function add(a = 0, b) {
  return a + b;
}`;
  const editor = textEditor(src, 3);
  const {ts, services, files, host} = specService(src, 'code.js');
  const {versions} = host;
  attachDocComments(editor, {ts, services, fileName: 'code.js', files, versions});
  editor.registered[0].exec(editor);
  return files['code.js'] === src && versions['code.js'] === '0';
}
const tests = [
  testEnterWritesTypedComment,
  testCaretLandsOnDescription,
  testEnterElsewhereDeclines,
  testDisabledDeclines,
  testServiceTextRestored,
];
export {tests};
