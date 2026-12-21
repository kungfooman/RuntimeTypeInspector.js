import {dump, installFakeBrowser} from '../../../src-unittest/index.js';
import {allByClass, createFakeAce} from '../editorDig.spec.js';
import {specService} from '../spec-program.js';
import {attachTypeExplorer} from './attachTypeExplorer.js';
const todoSource = `type Todo = {
  title: string;
};
const todo: Todo = {title: ''};`;
/**
 * Attaches the explorer to a fake ACE editor over the todo source, with its
 * panels as plain elements and every render counted.
 * @returns {object} The explorer, its panels and the render count.
 */
function attachTodo() {
  const editor = createFakeAce().edit();
  editor.setValue(todoSource);
  const {ts, services, files, host} = specService(todoSource, 'code.ts');
  const trailBox = document.createElement('div');
  const rowsBox = document.createElement('div');
  const opened = {count: 0};
  const explorer = attachTypeExplorer(editor, {
    ts,
    services,
    fileName: 'code.ts',
    files,
    versions: host.versions,
    trailBox,
    rowsBox,
    onOpen: () => opened.count++,
  });
  return {editor, explorer, trailBox, rowsBox, opened};
}
// We want: digging the annotated variable to open its annotation Todo as
// the one crumb and to tell the page, because the repl switches to the
// explorer tab on that signal.
function testDigRendersCrumbAndOpens() {
  const restore = installFakeBrowser();
  try {
    const {explorer, trailBox, opened} = attachTodo();
    explorer.startDigAt(3, 'const to'.length);
    const crumbs = allByClass(trailBox, 'crumb');
    return crumbs.length === 1 && dump(crumbs[0]) === 'Todo' && opened.count > 0;
  } finally {
    restore();
  }
}
// We want: F12 in the editor to dig the name under the cursor, here the
// Todo alias in its own declaration, because the explorer owns its editor
// commands and the page only attaches it.
function testF12DigsCursorName() {
  const restore = installFakeBrowser();
  try {
    const {editor, trailBox} = attachTodo();
    editor.selection.moveTo(0, 'type To'.length);
    editor.execCommand('digType');
    const crumbs = allByClass(trailBox, 'crumb');
    return crumbs.length === 1 && dump(crumbs[0]).startsWith('type Todo');
  } finally {
    restore();
  }
}
const tests = [
  testDigRendersCrumbAndOpens,
  testF12DigsCursorName,
];
export {tests};
