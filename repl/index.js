import {parse} from '@babel/parser';
import {ace} from 'ace-builds';
import ts from 'typescript';
import {
  parseJSDoc,
  docReaderDepFree,
  docReaderTS,
  canonicalDocEqual,
  canonicalDocCovers,
  addTypeChecks,
  expandType,
  expandTypeBabelTS,
  expandTypeDepFree,
  code2ast2code,
  ast2jsonForComparison,
  parserOptions,
  JSDocAnnotator,
  ts2js,
} from '@runtime-type-inspector/transpiler';
import * as ti  from '@runtime-type-inspector/transpiler';
import * as rti from '@runtime-type-inspector/runtime';
import {decodeBase64, encodeBase64} from '@runtime-type-inspector/runtime';
import {ast2wat} from './ast2wat.js';
import {
  attachCompletions,
  attachDiagnostics,
  attachDocComments,
  attachHoverCard,
  attachTypeExplorer,
  fetchModuleGraph,
  fetchRealLibFiles,
  syncedLanguageService,
} from './ace-intellisense/lib/index.js';
const hashvars = new Map(location.hash.slice(1).split('&').map(_ => _.split('=')));
if (!hashvars.get('action')) {
  hashvars.set('action', 'typechecking');
}
const currentAction = hashvars.get('action');
const selectAction = document.getElementById("action");
if (!(selectAction instanceof HTMLSelectElement)) {
  throw new Error('This module requires a <select id="action" ...');
}
const selectPreferredExpandType = document.getElementById('preferred-expand-type');
if (!(selectPreferredExpandType instanceof HTMLSelectElement)) {
  throw new Error('This module requires a <select id="action" ...');
}
function setHash() {
  const left = encodeBase64(getLeft());
  const right = encodeBase64(getRight());
  location.hash = `action=${selectAction.value}&left=${left}&right=${right}`;
}
// selectPreferredExpandType.value;
selectAction.value = currentAction;
const buttonREPL = document.getElementById('repl');
if (!(buttonREPL instanceof HTMLButtonElement)) {
  throw new Error('This module requires a <button id="repl" ...');
}
const inputLeft = document.getElementById('left');
if (!(inputLeft instanceof HTMLInputElement)) {
  throw 'This module requires a <input id="left" ...';
}
const inputRight = document.getElementById('right');
if (!(inputRight instanceof HTMLInputElement)) {
  throw 'This module requires a <input id="right" ...';
}
inputLeft.onchange = (event) => {
  const {checked} = event.target;
  if (checked) {
    // Unhide right editor and resize right one to half size again
    aceDivLeft.style.display = "";
    setHalfSizeLeft();
    setHalfSizeRight();
  } else {
    // Hide left editor and resize right one to full size
    aceDivLeft.style.display = "none";
    Object.assign(rightPane.style, {
      position: "absolute",
      left: "0vw",
      top: "40px",
      width: "100vw",
      height: "calc(100vh - 40px)",
    });
  }
}
inputRight.onchange = (event) => {
  const {checked} = event.target;
  if (checked) {
    // Unhide left editor and resize right one to half size again
    rightPane.style.display = "";
    setHalfSizeLeft();
    setHalfSizeRight();
  } else {
    // Hide left editor and resize right one to full size
    rightPane.style.display = "none";
    Object.assign(aceDivLeft.style, {
      position: "absolute",
      left: "0vw",
      top: "40px",
      width: "100vw",
      height: "calc(100vh - 40px)",
    });
  }
}
function getPreferredExpandType() {
  const {value} = selectPreferredExpandType;
  if (value == 'expandTypeTS') {
    return expandType;
  }
  return expandTypeDepFree;
}
function getCodeForAction() {
  switch (getAction()) {
    case 'typechecking':
      return "const ret = addTypeChecks(jsdoc, {expandType: getPreferredExpandType()});\nsetRight(ret);";
    case 'jsdoc':
      return "const ret = parseJSDoc(jsdoc);\nsetRight(JSON.stringify(ret, null, 2));";
    case 'docreader':
      return "setRight(docReaderAll(jsdoc));";
    case 'code2ast2code':
      return "const ret = code2ast2code(jsdoc);\nsetRight(ret);";
    case 'ts2js':
      return "const ret = ts2js(jsdoc);\nsetRight(ret);";
    case 'ast2wat':
      return 'setRight(ast2wat(parse(getLeft())));';
    case 'expand-type':
      return 'setRight(expandTypeAll(jsdoc));';
  }
  return '// This action has no special code';
}
/**
 * @param {string} name - The name.
 * @param {any} data - Function or object.
 * @returns {string}
 */
function data2code(name, data) {
  if (data instanceof Function) {
    return data.toString();
  } else if (data instanceof Object && data !== null) {
    return `let ${name} = ${JSON.stringify(data, null, 2)};`;
  }
  return `// data2code> unhandled type: name=${name}, type of data: ${typeof data}`;
}
/**
 * Since Asserter extends Stringifier, it needs to appear afterwards.
 * @param {string} a 
 * @param {string} b 
 * @returns {-1|0|1}
 */
function compareBaseClasses(a, b) {
  if (a.startsWith("class Asserter") && b.startsWith("class Stringifier")) {
    return 1;
  }
  if (b.startsWith("class Asserter") && a.startsWith("class Stringifier")) {
    return -1;
  }
  return 0;
}
function activateREPL() {
  const code = Object.entries(ti)
    .map(([key, val]) => data2code(key, val))
    .sort(compareBaseClasses)
    .join('\n');
  const codeLocal = [getPreferredExpandType, expandTypeAll, docReaderOne, docReaderAll].join('\n');
  const leftContent = aceEditorLeft.getValue().replaceAll('`', '\\`');
  const leftContentAsCode = `const jsdoc = \`${leftContent}\`;`;
  const out = [leftContentAsCode, code, codeLocal, getCodeForAction()].join('\n');
  setLeft(out);
  // @ts-ignore
  selectAction.value = "eval";
}
/**
 * @todo remove import/exports of RTI Runtime, since we are injecting them
 */
function activateREPLRuntime() {
  /** @type {Partial<typeof rti>} */
  const fixedModule = {...rti};
  delete fixedModule.warnedTable;
  delete fixedModule.typePanel;
  const code = Object.entries(fixedModule)
    .map(([key, val]) => data2code(key, val))
    .join('\n');
  const precode = [
    'import {DisplayAnything} from "@runtime-type-inspector/runtime";',
  ].join('\n');
  const postcode = [
    // options.warned needs to be cleared since it contains "tr" values from old session
    'clearObject(options.warned)',
    // replacers because we get the old/initialized values that need to be renewed
    'const warnedTable = createTable();',
    'const typePanel = new TypePanel();',
  ].join('\n');
  const right = getRight().replace('import {inspect', '// import {inspect}');
  const newCode = [precode, code, postcode, right].join('\n');
  setRight(newCode);
}
buttonREPL.onclick = activateREPL;
Object.assign(window, {
  parse,
  ts,
  ti, ...ti,
  rti, ...rti,
});
let lastStats = {};
function statsPrint() {
  console.table(lastStats);
}
/**
 * @param {string} value - New value for left editor.
 */
function setLeft(value) {
  if (typeof value !== 'string') {
    aceEditorRight.setValue(`Cannot set type ${typeof value}`);
    return;
  }
  aceEditorLeft.setValue(value);
  aceEditorLeft.clearSelection(); // setValue() selects everything, so unselect it now
}
/**
 * @param {string} value - New value for right editor.
 */
function setRight(value) {
  if (typeof value !== 'string') {
    aceEditorRight.setValue(`Cannot set type ${typeof value}`);
    return;
  }
  aceEditorRight.setValue(value);
  aceEditorRight.clearSelection(); // setValue() selects everything, so unselect it now
}
function getLeft() {
  return aceEditorLeft.getValue();
}
function getRight() {
  return aceEditorRight.getValue();
}
function actionAST() {
  const ast = parse(getLeft(), parserOptions);
  const out = JSON.stringify(ast, function (name, val) {
    if (name === "loc" || name === "start" || name === "end") {
      return undefined; // remove
    }
    return val; // keep
  }, 2);
  setRight(out);
}
function actionAST_Annotator() {
  const ast = parse(getLeft(), parserOptions);
  new JSDocAnnotator().annotate(ast);
  const out = JSON.stringify(ast, function (name, val) {
    if (name === "loc" || name === "start" || name === "end") {
      return undefined; // remove
    }
    return val; // keep
  }, 2);
  setRight(out);
}
function actionAST_TS() {
  const str = getLeft();
  const ast = ts.createSourceFile('repl.ts', str, ts.ScriptTarget.Latest, false /*setParentNodes*/);
  const out = JSON.stringify(ast, function(name, val) {
    if (name === "parent") {
      return undefined; // remove
    }
    return val; // keep
  }, 2);
  setRight(out);
}
function actionAST_BabelTS() {
  const str = getLeft();
  const ast = parse(str, {plugins: ['typescript'], sourceType: "module"});
  const out = JSON.stringify(ast, null, 2);
  setRight(out);
}
/**
 * @param {string} type - The type like `...string`.
 * @returns {string} Structured output of all expandType functions.
 */
function expandTypeAll(type) {
  let out = '';
  out += '// expandTypeTS:\n';
  try {
    const ts = expandType(type);
    out += JSON.stringify(ts, null, 2) + '\n';
  } catch (e) {
    out += e + '\n';
  }
  out += '// expandTypeBabelTS:\n';
  try {
    const babelts = expandTypeBabelTS(type);
    out += JSON.stringify(babelts, null, 2) + '\n';
  } catch (e) {
    out += e + '\n';
  }
  out += '// expandTypeDepFree:\n';
  try {
    const depFree = expandTypeDepFree(type);
    out += JSON.stringify(depFree, null, 2) + '\n';
  } catch (e) {
    out += e + '\n';
  }
  return out;
}
function actionExpandType() {
  setRight(expandTypeAll(getLeft()));
}
function actionJSDoc() {
  const ret = parseJSDoc(getLeft());
  /** @type {string} */
  let out;
  if (ret === undefined) {
    out = '// parseJSDoc returned undefined';
  } else {
    out = '// parseJSDoc output:\n' + JSON.stringify(ret, null, 2);
  }
  setRight(out);
}
/**
 * Lowers one JSDoc comment block through both readers and shows both
 * JSON documents plus the verdict: structurally equal, covered (merged
 * container granularity), or drift (with both sides inline).
 * @param {string} comment - One `/** *\/` comment block.
 * @returns {string} Right-editor text for the block.
 */
function docReaderOne(comment) {
  const bare = comment.replace(/^\/\*\*\s?/, '').replace(/\s?\*\/$/, '');
  const depfree = docReaderDepFree(bare);
  let both = '// docReaderDepFree:\n' + JSON.stringify(depfree, null, 2) + '\n';
  try {
    const fromTs = docReaderTS(bare);
    both += '// docReaderTS:\n' + JSON.stringify(fromTs, null, 2) + '\n';
    if (canonicalDocEqual(depfree, fromTs)) {
      both += '// verdict: SAME';
    } else if (canonicalDocCovers(depfree, fromTs)) {
      both += '// verdict: SAME (covered: container + sub-rows)';
    } else {
      both += '// verdict: DRIFT';
    }
  } catch (error) {
    both += '// docReaderTS threw: ' + error + '\n';
  }
  return both;
}
/**
 * Runs both readers over every `/** *\/` block in the left editor: a
 * whole JS file feeds one document per comment instead of one document
 * for the file, so each block gets its own verdict.
 * @param {string} source - Left-editor text (JS source or bare JSDoc).
 * @returns {string} Right-editor text.
 */
function docReaderAll(source) {
  const blocks = source.match(/\/\*\*[\s\S]*?\*\//g);
  if (blocks === null) {
    return docReaderOne(source);
  }
  return blocks.map((block, index) => '// block ' + (index + 1) + ':\n' + docReaderOne(block)).join('\n');
}
function actionDocReader() {
  setRight(docReaderAll(getLeft()));
}
function actionTypeChecking() {
  const expandType = getPreferredExpandType();
  const filename = 'repl.js';
  setRight(addTypeChecks(getLeft(), {expandType, filename}));
}
/**
 * @todo use Monaco Diff Editor
 * @param {string} left - Left source code.
 * @param {string} right - Right source code.
 */
function compareAST(left = getLeft(), right = getRight()) {
  const l = parse(left , {sourceType: 'module'});
  const r = parse(right, {sourceType: 'module'});
  const ljson = ast2jsonForComparison(l);
  const rjson = ast2jsonForComparison(r);
  const test = ljson === rjson;
  const _ = test ? ' ' : ' NOT ';
  console.log(`AST is ${_} equal`);
  // todo add conversion buttons
  //console.log('ljson', ljson);
  //console.log('rjson', rjson);
  setLeft(ljson);
  setRight(rjson);
}
function actionCode2Ast2Code() {
  const content = getLeft();
  const out = code2ast2code(content);
  if (!out) {
    setRight("// code2ast2code failed");
    return;
  }
  setRight(out);
  // compareAST(content, out);
}
function actionTS2JS() {
  setRight(ts2js(getLeft()));
}
function actionAST2WAT() {
  const content = getLeft();
  const ast = parse(content, {sourceType: 'module'});
  const out = ast2wat(ast);
  setRight(out);
}
async function runAction() {
  const action = getAction();
  rightIsJavaScript = javaScriptActions.has(action);
  showRightTab('output');
  switch (action) {
    case 'ast':
      await actionAST();
      break;
    case 'ast-annotator':
      await actionAST_Annotator();
      break;
    case 'ast-ts':
      await actionAST_TS();
      break;
    case 'ast-babel-ts':
      await actionAST_BabelTS();
      break;
    case 'jsdoc':
      await actionJSDoc();
      break;
    case 'docreader':
      await actionDocReader();
      break;
    case 'typechecking':
      await actionTypeChecking();
      break;
    case 'code2ast2code':
      await actionCode2Ast2Code();
      break;
    case 'ts2js':
      await actionTS2JS();
      break;
    case 'ast2wat':
      await actionAST2WAT();
      break;
    case 'eval':
      eval(aceEditorLeft.getValue());
      break;
    case 'expand-type':
      await actionExpandType();
      break;
    default:
      setRight(`Action ${action} not implemented`);
  }
}
async function insertTypes() {
  const ret = await postData('insertTypes', {
    file: aceEditorLeft.getValue()
  });
  ret.logs?.map(_ => console.log(..._));
  ret.warns?.map(_ => console.warn(..._));
  console.log(ret);
  if (ret.success) {
    lastStats = ret.stats;
    statsPrint();
    aceEditorRight.setValue(ret.result);
    if (ret.insertTypesAndEval) {
      eval(ret.result.replaceAll('export ', ''));
    }
  } else {
    aceEditorRight.setValue(JSON.stringify(ret, null, 2));
  }
  aceEditorRight.clearSelection(); // setValue() selects everything, so unselect it now
}
/**
 * @typedef {'typechecking'|'code2ast2code'|'ast'|'ast-annotator'|'ast-ts'|'jsdoc'|'docreader'|'eval'|'expand-type'|'ast2wat'} Action
 */
/** @returns {Action} */
const getAction = () => selectAction.value;
/**
 * @param {string} id - The ID.
 * @returns {HTMLDivElement} - The DIV element.
 */
function createDivWithId(id) {
  let div = document.getElementById(id);
  if (!div) {
    div = document.createElement('div');
    div.id = id;
  }
  if (!(div instanceof HTMLDivElement)) {
    throw "createDivWithId> div creation failed";
  }
  return div;
}
const aceDivLeft = createDivWithId("aceDivLeft");
const aceDivRight = createDivWithId("aceDivRight");
// The right pane holds the output editor and the Type Explorer as two tabs,
// so digging a type never costs the editors any width.
const rightPane = document.createElement('div');
const rightTabs = document.createElement('div');
rightTabs.className = 'right-tabs';
const outputTab = document.createElement('button');
outputTab.textContent = 'Output';
const explorerTab = document.createElement('button');
explorerTab.textContent = 'Type Explorer';
rightTabs.append(outputTab, explorerTab);
const explorerBox = document.createElement('div');
explorerBox.id = 'typeexplorer';
const digTrailBox = document.createElement('div');
digTrailBox.id = 'digtrail';
digTrailBox.innerHTML = '<span class="dig-hint">Ctrl+click or F12 a type in the left editor to dig in.</span>';
const digRowsBox = document.createElement('div');
digRowsBox.id = 'digrows';
explorerBox.append(digTrailBox, digRowsBox);
aceDivRight.className = 'right-content';
explorerBox.className = 'right-content';
rightPane.append(rightTabs, aceDivRight, explorerBox);
document.body.append(aceDivLeft, rightPane);
/**
 * Shows one tab of the right pane, output editor or Type Explorer.
 * @param {'output'|'explorer'} tab - The tab to show.
 */
function showRightTab(tab) {
  const showExplorer = tab === 'explorer';
  explorerBox.style.display = showExplorer ? '' : 'none';
  aceDivRight.style.display = showExplorer ? 'none' : '';
  explorerTab.classList.toggle('active', showExplorer);
  outputTab.classList.toggle('active', !showExplorer);
  if (!showExplorer) {
    // ACE measures nothing while hidden, so it relayouts once visible again.
    aceEditorRight.resize();
  }
}
outputTab.onclick = () => showRightTab('output');
explorerTab.onclick = () => showRightTab('explorer');
function setHalfSizeLeft() {
  Object.assign(aceDivLeft.style, {
    position: "absolute",
    left: "0px",
    top: "40px",
    width: "50vw",
    height: "calc(100vh - 40px)",
  });
}
function setHalfSizeRight() {
  Object.assign(rightPane.style, {
    position: "absolute",
    left: "50vw",
    top: "40px",
    width: "50vw",
    height: "calc(100vh - 40px)",
  });
}
setHalfSizeLeft();
setHalfSizeRight();
/**
 * @param {string} id - ID of editor.
 * @param {string} txt - Initial text of editor.
 * @param {Function} execShiftEnter - Function for Shift+Enter
 * @param {Function} execAltEnter - Function for Alt+Enter
 * @returns {ACE.Editor} The ACE editor.
 */
function setupAce(id, txt, execShiftEnter, execAltEnter) {
  const aceEditor = ace.edit(id);
  aceEditor.setFontSize(20);
  aceEditor.setTheme('ace/theme/chrome');
  aceEditor.session.setMode('ace/mode/javascript');
  aceEditor.session.setUseWorker(false);
  aceEditor.session.setOptions({
    tabSize: 2,
    useSoftTabs: true
  });
  aceEditor.setValue(txt);
  aceEditor.clearSelection(); // setValue() selects everything, so unselect it now
  aceEditor.commands.addCommand({
    name: 'Insert types',
    bindKey: {win: 'Shift-Enter', mac: 'Shift-Enter'},
    exec: execShiftEnter
  });
  aceEditor.commands.addCommand({
    name: 'Show AST',
    bindKey: {win: 'Alt-Enter', mac: 'Alt-Enter'},
    exec: execAltEnter
  });
  return aceEditor;
}
const aceEditorLeft = setupAce(
  'aceDivLeft',
  `// Shift-Enter: convert content of left editor,
//              write result to right editor
// Tip: open F12/DevTools to see errors and warnings
// Press Shift-Enter in right editor to eval result.
import {TypePanel} from '@runtime-type-inspector/runtime';
/**
 * @param {number} a
 * @param {number} b
 */
function add(a, b) {
  return a + b;
}
/** @type {number[]} */
const arr = [10_20];
const [a, b] = arr;
const ret = add(a, b);
console.log("ret", ret);
const typePanel = new TypePanel();
Object.assign(window, {add, typePanel});
`,
  //editor => insertTypes(),
  editor => runAction(),
  editor => actionAST()
);
const aceEditorRight = setupAce(
  'aceDivRight',
  '// Result editor',
  editor => runRightEditor(),
  editor => console.log("right alt")
);
function runRightEditor() {
  const src = getRight();
  if (src.includes('import') || src.includes('export')) {
    const script = document.createElement("script");
    script.type = "module";
    script.textContent = src;
    document.head.append(script);
    return;
  }
  eval(src);
}
// The lib files the language services type against: the ES2015 standard
// library plus the DOM, because repl code talks to window and console.
const intellisenseLibFileNames = [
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
  'lib.dom.d.ts',
];
// The actions whose output is JavaScript. Every other action prints JSON,
// WAT or plain text, and the right editor's IntelliSense goes quiet then.
const javaScriptActions = new Set([
  'typechecking',
  'code2ast2code',
  'ts2js',
]);
let rightIsJavaScript = javaScriptActions.has(getAction());
/**
 * Gives both editors the IntelliSense of ace-intellisense, each with a
 * language service of its own that knows the runtime package by its import
 * name: hover cards, squiggles with gutter marks, and completions. The left
 * editor is checked as JSDoc typed JavaScript and digs into the Type
 * Explorer tab. The right editor only shows types and syntax problems, and
 * only while it holds the JavaScript output of an action.
 * @returns {Promise<void>} Resolves once both editors are wired.
 */
async function attachIntellisense() {
  const libUrl = new URL('node_modules/typescript/lib/', import.meta.url).href;
  const runtimeUrl = import.meta.resolve('@runtime-type-inspector/runtime');
  const [libFiles, runtimeFiles] = await Promise.all([
    fetchRealLibFiles(fetch, libUrl, intellisenseLibFileNames),
    fetchModuleGraph(ts, fetch, runtimeUrl),
  ]);
  await new Promise((resolve) => {
    ace.config.loadModule('ace/ext/language_tools', resolve);
  });
  const baseFiles = {...libFiles, ...runtimeFiles};
  const runtimePath = new URL(runtimeUrl).pathname;
  const sides = [
    {
      editor: aceEditorLeft,
      fileName: 'input.js',
      checkJs: true,
      isEnabled: undefined,
    },
    {
      editor: aceEditorRight,
      fileName: 'output.js',
      checkJs: false,
      isEnabled: () => rightIsJavaScript,
    },
  ];
  for (const {editor, fileName, checkJs, isEnabled} of sides) {
    const compilerOptions = {
      target: ts.ScriptTarget.Latest,
      lib: ['lib.es2015.d.ts', 'lib.dom.d.ts'],
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      baseUrl: '/',
      paths: {
        '@runtime-type-inspector/runtime': [runtimePath],
      },
      allowJs: true,
      checkJs,
      strict: true,
    };
    const {services, files, versions} = syncedLanguageService(
      ts,
      editor,
      baseFiles,
      fileName,
      compilerOptions,
    );
    let explorer;
    if (editor === aceEditorLeft) {
      explorer = attachTypeExplorer(editor, {
        ts,
        services,
        fileName,
        files,
        versions,
        trailBox: digTrailBox,
        rowsBox: digRowsBox,
        onOpen: () => showRightTab('explorer'),
      });
    }
    const tooltip = document.createElement('div');
    tooltip.className = 'hover-card';
    document.body.append(tooltip);
    attachHoverCard(editor, {
      ts,
      services,
      fileName,
      files,
      tooltip,
      onDig: explorer?.digToken,
      onDigAt: explorer?.startDigAt,
      isEnabled,
    });
    attachDiagnostics(editor, {ts, services, fileName, Range: ace.Range, isEnabled});
    attachCompletions(editor, {ts, services, fileName, files, isEnabled});
    attachDocComments(editor, {ts, services, fileName, files, versions, isEnabled});
  }
}
showRightTab('output');
attachIntellisense();
if (hashvars.get('left')) {
  setLeft(decodeBase64(hashvars.get('left')));
}
if (hashvars.get('right')) {
  setRight(decodeBase64(hashvars.get('right')));
}
export {
  setHash,
  hashvars,
  selectAction,
  selectPreferredExpandType,
  buttonREPL,
  aceDivLeft,
  aceDivRight,
  aceEditorLeft,
  aceEditorRight,
  setLeft,
  setRight,
  getLeft,
  getRight,
  compareAST,
  getPreferredExpandType,
  expandTypeAll,
  docReaderOne,
  docReaderAll,
  runAction,
  data2code,
  activateREPL,
  activateREPLRuntime,
};
