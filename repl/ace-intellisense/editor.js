window.module = {exports: {}};
// Zero build steps: the compiler and its libs load straight from the
// workspace node_modules, same origin, so the browser never asks for
// local-network access. Custom fork without touching code:
//   editor.html?ts=http://127.0.0.1:8000/built/local/typescript.js&code=code-01.js
// Libs always load from the directory the compiler came from.
import {
  attachCompletions,
  attachDiagnostics,
  attachDocComments,
  attachHoverCard,
  attachTypeExplorer,
  createLanguageServiceHost,
  editorLanguage,
  fetchRealLibFiles,
  filePickerEntries,
  resolveCodePath,
} from './lib/index.js';
import {genJsx} from '@runtime-type-inspector/runtime';
const Link = genJsx('a');
const params = new URLSearchParams(location.search);
export const tsUrl = params.get('ts') || new URL('../node_modules/typescript/lib/typescript.js', import.meta.url).href;
export const codeParam = params.get('code') || 'code-02.ts';
export const codeFile = resolveCodePath(codeParam);
export const language = editorLanguage(codeFile);
export const exampleFile = language.exampleFile;
await import(tsUrl);
const debug = false;
export const ts = window.module.exports;
export const code = await (await fetch(codeFile)).text();
export const url = tsUrl.slice(0, tsUrl.lastIndexOf('/') + 1);
export const realFileNames = [
  'lib.es2015.d.ts',
  'lib.es5.d.ts',
  'lib.es2015.core.d.ts',
  'lib.es2015.collection.d.ts',
  'lib.es2015.iterable.d.ts',
  'lib.es2015.generator.d.ts',
  'lib.es2015.promise.d.ts',
  'lib.es2015.proxy.d.ts',
  'lib.es2015.reflect.d.ts',
  'lib.es2015.symbol.d.ts',
  'lib.es2015.symbol.wellknown.d.ts',
];
export const realFiles = await fetchRealLibFiles(fetch, url, realFileNames);
export const virtualFiles = {...realFiles, [exampleFile]: code};
export const versions = {[exampleFile]: '0'};
export const options = {
  target: ts.ScriptTarget.Latest,
  lib: ['lib.es2015.d.ts'],
  allowJs: true,
  checkJs: true,
  strict: true,
};
export const host = createLanguageServiceHost(ts, virtualFiles, versions, options, 'lib.es2015.d.ts');
export const services = ts.createLanguageService(host);
export const editor = ace.edit('editor');
editor.setTheme('ace/theme/monokai');
ace.config.setModuleUrl('ace/mode/javascript', './ace-modes/mode-javascript.js');
// TypeScript demos use the stock ACE mode from the compiler directory while
// JavaScript demos keep the vendored mode registered above.
editor.session.setMode(language.aceMode);
editor.session.setUseWorker(false); // Disables the worker that runs Ace's syntax checking - we use IntelliSense instead
editor.session.setUseWrapMode(false);
editor.setValue(code);
editor.selection.clearSelection();
// Explorer sidebar: one link per demo file, relocating through ?code= so a
// click reloads the editor on that file while keeping a custom ?ts= compiler.
export const codeFiles = [
  'code-00.ts',
  'code-00.js',
  'code-01.js',
  'code-02.ts',
  'code-03.ts',
  'code-errors.ts',
  'ts test type programming.ts',
];
const picker = document.getElementById('filepicker');
const links = filePickerEntries(codeFiles, codeParam, params.get('ts')).map((entry) => {
  const className = entry.active ? 'active' : undefined;
  return Link({href: entry.href, className}, entry.name);
});
picker.append(...links);
// Type Explorer sidebar: Ctrl+click or F12 digs the name under the cursor.
const explorer = attachTypeExplorer(editor, {
  ts,
  services,
  fileName: exampleFile,
  files: virtualFiles,
  versions,
  trailBox: document.getElementById('digtrail'),
  rowsBox: document.getElementById('digrows'),
});
// The hover card digs into the Type Explorer: a name in the card starts a
// fresh dig at that name, and the heading digs the hovered spot itself.
attachHoverCard(editor, {
  ts,
  services,
  fileName: exampleFile,
  files: virtualFiles,
  tooltip: document.getElementById('tooltip'),
  onDig: explorer.digToken,
  onDigAt: explorer.startDigAt,
});
editor.on('change', function() {
  virtualFiles[exampleFile] = editor.getValue();
  versions[exampleFile] = (parseInt(versions[exampleFile]) + 1).toString();
});
attachDiagnostics(editor, {ts, services, fileName: exampleFile, Range: ace.Range});
attachCompletions(editor, {ts, services, fileName: exampleFile, files: virtualFiles});
attachDocComments(editor, {
  ts,
  services,
  fileName: exampleFile,
  files: virtualFiles,
  versions,
});
