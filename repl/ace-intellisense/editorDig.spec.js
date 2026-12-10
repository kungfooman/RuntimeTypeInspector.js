import {dump, installFakeBrowser} from '../../src-unittest/index.js';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
/**
 * Serves demo code plus compiler lib files from disk, because node has no
 * page origin to fetch them from the way the browser does.
 * @param {string} url - The requested URL.
 * @returns {Promise<{text: Function}>} The file text.
 */
function stubFetch(url) {
  const text = String(url);
  if (text.endsWith('.d.ts')) {
    const base = text.slice(text.lastIndexOf('/') + 1);
    const full = path.join(here, '..', '..', 'node_modules', 'typescript', 'lib', base);
    return Promise.resolve({text: async () => fs.readFileSync(full, 'utf8')});
  }
  const full = path.join(here, text);
  return Promise.resolve({text: async () => fs.readFileSync(full, 'utf8')});
}
/**
 * Builds the ACE surface `editor.js` touches at import plus the drive
 * surface the tests need: `setValue` syncs like keystrokes, `moveTo` aims
 * the cursor, `execCommand('digType')` starts the dig.
 * @returns {object} Fake ACE global.
 */
function createFakeAce() {
  const commands = {};
  const changeHandlers = [];
  const containerListeners = {};
  const selection = {
    row: 0,
    column: 0,
    getCursor() {
      return {row: this.row, column: this.column};
    },
    clearSelection() {},
    moveTo(row, column) {
      this.row = row;
      this.column = column;
    },
  };
  const session = {
    setMode() {},
    setUseWorker() {},
    setUseWrapMode() {},
    getMarkers() {
      return {};
    },
    removeMarker() {},
    addMarker() {},
    setAnnotations() {},
    getDocument() {
      return {
        indexToPosition: (offset) => {
          return {row: 0, column: offset};
        },
      };
    },
  };
  const editor = {
    value: '',
    session,
    selection,
    commands: {
      addCommand(command) {
        commands[command.name] = command;
      },
    },
    container: {
      addEventListener(type, fn) {
        (containerListeners[type] ??= []).push(fn);
      },
      removeEventListener(type, fn) {
        containerListeners[type] = (containerListeners[type] ?? []).filter((_) => _ !== fn);
      },
      contains() {
        return false;
      },
    },
    renderer: {
      screenToTextCoordinates() {
        return {row: 0, column: 0};
      },
      pixelToScreenCoordinates() {
        return {row: 0, column: 0};
      },
      textToScreenCoordinates() {
        return {row: 0, column: 0, pageX: 0, pageY: 0};
      },
    },
    on(type, fn) {
      if (type === 'change') {
        changeHandlers.push(fn);
      }
    },
    setTheme() {},
    setOptions() {},
    setValue(next) {
      this.value = next;
      for (const fn of changeHandlers) {
        fn();
      }
    },
    getValue() {
      return this.value;
    },
    gotoLine() {},
    focus() {},
    execCommand(name) {
      commands[name].exec();
    },
  };
  return {
    edit() {
      return editor;
    },
    config: {
      setModuleUrl() {},
    },
    Range: class {
      constructor(startRow, startColumn, endRow, endColumn) {
        this.startRow = startRow;
        this.startColumn = startColumn;
        this.endRow = endRow;
        this.endColumn = endColumn;
      }
      contains() {
        return false;
      }
    },
  };
}
/**
 * Boots a fresh `editor.js` under the fake browser: the TypeScript module
 * loads through a data URL shim because node cannot run the UMD bundle the
 * browser global path expects, and the query tag keeps each boot isolated.
 * @param {string} tag - The cache-busting tag.
 * @returns {Promise<{mod: object, done: Function}>} Editor module plus restore.
 */
async function bootEditor(tag) {
  const restoreBrowser = installFakeBrowser();
  const savedFetch = globalThis.fetch;
  const savedAce = globalThis.ace;
  globalThis.fetch = stubFetch;
  globalThis.ace = createFakeAce();
  globalThis.window.__ts = ts;
  // The tag keeps the shim itself distinct per boot, because node caches
  // data URL imports and a cached shim would skip repopulating exports.
  const shim = 'data:text/javascript,window.module.exports=window.__ts;//' + tag;
  globalThis.location.search = '?ts=' + encodeURIComponent(shim);
  const mod = await import('./editor.js?case=' + tag);
  return {
    mod,
    done() {
      if (savedFetch === undefined) {
        delete globalThis.fetch;
      } else {
        globalThis.fetch = savedFetch;
      }
      if (savedAce === undefined) {
        delete globalThis.ace;
      } else {
        globalThis.ace = savedAce;
      }
      restoreBrowser();
    },
  };
}
/**
 * Collects every node carrying a class name, depth first.
 * @param {*} node - The subtree to search.
 * @param {string} cls - The class name.
 * @returns {Array} Matching nodes.
 */
function allByClass(node, cls) {
  const out = [];
  const walk = (current) => {
    if (current === undefined || current === null || typeof current === 'string') {
      return;
    }
    const names = typeof current.className === 'string' ? current.className.split(' ') : [];
    if (names.includes(cls)) {
      out.push(current);
    }
    for (const child of current.children ?? []) {
      walk(child);
    }
  };
  walk(node);
  return out;
}
/**
 * Sleeps past the input debounce so the live probe has run.
 * @param {number} ms - The wait.
 * @returns {Promise<void>} Nothing.
 */
function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
/**
 * Ctrl+clicking the Double name in its own alias declaration opens the
 * abstract generic view with an Inputs section and one box per parameter,
 * so the user can try arguments with no usage site at all.
 * @returns {Promise<boolean>} True when the T input renders.
 */
async function testAbstractGenericInputRenders() {
  const {mod, done} = await bootEditor('renders');
  try {
    mod.editor.setValue('type Double<T> = [T, T];');
    mod.editor.selection.moveTo(0, 7);
    mod.editor.execCommand('digType');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    if (dump(rows).includes('Inputs') === false || inputs.length !== 1) {
      console.warn('expected Inputs plus one T box, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Typing 123 into the abstract Value input specializes the live view: the
 * evaluated readout `Double<123> = [123, 123]` appears with new rows and
 * no error or hint left, so the user sees the test evaluated instead of
 * member rows that look exactly like the abstract ones. Drives the real
 * tour file and a real event dispatch, like the browser does.
 * @returns {Promise<boolean>} True when typing updates the rows.
 */
async function testLiveInputSpecializes() {
  const {mod, done} = await bootEditor('live');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    const lines = src.split('\n');
    const line = lines.findIndex((text) => text.includes('type Double<'));
    if (line === -1) {
      console.warn('expected a Double alias in code-00.ts');
      return false;
    }
    mod.editor.setValue(src);
    mod.editor.selection.moveTo(line, lines[line].indexOf('Double') + 1);
    mod.editor.execCommand('digType');
    const rows = globalThis.document.getElementById('digrows');
    const [input] = allByClass(rows, 'dig-input');
    if (input === undefined) {
      console.warn('expected a Value input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const opened = dump(rows);
    if (opened.includes('Double<Value>') === false || opened.includes('unshift')) {
      console.warn('expected an alias header without member spam, got: ' + opened.slice(0, 500));
      return false;
    }
    const before = allByClass(rows, 'dig-row').length;
    input.value = '123';
    input.fire('input');
    await sleep(450);
    const text = dump(rows);
    const errors = allByClass(rows, 'dig-error').length;
    const hints = allByClass(rows, 'dig-hint').length;
    const after = allByClass(rows, 'dig-row').length;
    const deeperCount = text.split('Dig deeper').length - 1;
    // The header carries the resolved shape while the readout maps the
    // specialization, and the live rows carry the evaluated members.
    const resolvedCount = text.split('[123, 123]').length - 1;
    const specializedCount = text.split('Double<123>').length - 1;
    if (text.includes('Double<123> = [123, 123]') === false) {
      console.warn('expected a Double<123> readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (errors > 0 || hints > 0 || after <= before || deeperCount !== 1 || specializedCount !== 1 || resolvedCount !== 2 || text.includes('0: 123') === false) {
      console.warn('expected live rows, got errors=' + errors + ' hints=' + hints +
        ' rows ' + before + '->' + after + ' deeper x' + deeperCount + ' specialized x' + specializedCount + ' resolved x' + resolvedCount + ': ' + text.slice(0, 800));
      return false;
    }
    // Clearing the input restores the abstract header and the hint.
    input.value = '';
    input.fire('input');
    await sleep(450);
    const cleared = dump(rows);
    const clearedHints = allByClass(rows, 'dig-hint').length;
    if (cleared.includes('Double<123>') || clearedHints !== 1 || cleared.includes('Double<Value>') === false) {
      console.warn('expected the abstract view back, got: ' + cleared.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Wakes the Triple alias through its name at the cursor: finds the
 * declaration line of an alias in demo source and digs its name.
 * @param {object} mod - The booted editor module.
 * @param {string} src - The demo source.
 * @param {string} name - The alias name.
 * @returns {void} Nothing.
 */
function digAliasName(mod, src, name) {
  const lines = src.split('\n');
  const line = lines.findIndex((text) => text.includes('type ' + name + '<'));
  mod.editor.setValue(src);
  mod.editor.selection.moveTo(line, lines[line].indexOf(name) + 1);
  mod.editor.execCommand('digType');
}
/**
 * The variadic alias offers its input and specializes through the spread:
 * Triple spreads a generic reference, so the hovered type links no
 * holder, yet typing boolean must still evaluate to three members.
 * @returns {Promise<boolean>} True when Triple specializes live.
 */
async function testTripleAbstractInputSpecializes() {
  const {mod, done} = await bootEditor('triple');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAliasName(mod, src, 'Triple');
    const rows = globalThis.document.getElementById('digrows');
    const [input] = allByClass(rows, 'dig-input');
    if (input === undefined) {
      console.warn('expected a Value input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const opened = dump(rows);
    if (opened.includes('Triple<Value>') === false) {
      console.warn('expected a Triple header, got: ' + opened.slice(0, 500));
      return false;
    }
    input.value = 'boolean';
    input.fire('input');
    await sleep(450);
    const text = dump(rows);
    const errors = allByClass(rows, 'dig-error').length;
    if (text.includes('Triple<boolean> = [boolean, boolean, boolean]') === false) {
      console.warn('expected a Triple readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (errors > 0 || text.includes('0: boolean') === false || text.includes('2: boolean') === false) {
      console.warn('expected three live members, got errors=' + errors + ': ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
export const tests = [testAbstractGenericInputRenders, testLiveInputSpecializes, testTripleAbstractInputSpecializes, testNestedReferenceBlanksUnboundInput, testNestedReferenceKeepsOuterValue];
export {bootEditor, allByClass};
/**
 * Wakes the nested Double through the Quad line: finds the inner reference
 * and digs it, the way Ctrl+click does on a fresh view.
 * @param {object} mod - The booted editor module.
 * @param {string} src - The demo source.
 * @returns {void} Nothing.
 */
function digNestedDouble(mod, src) {
  const lines = src.split('\n');
  const line = lines.findIndex((text) => text.includes('type Quad<'));
  mod.editor.setValue(src);
  mod.editor.selection.moveTo(line, lines[line].indexOf('Double') + 1);
  mod.editor.execCommand('digType');
}
/**
 * The nested reference blanks its unbound input instead of probing the
 * bare name, because Value is Quad's parameter and means nothing at the
 * top level, while a blank input invites a type that evaluates.
 * @returns {Promise<boolean>} True when the nested input renders blank.
 */
async function testNestedReferenceBlanksUnboundInput() {
  const {mod, done} = await bootEditor('nested-blank');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digNestedDouble(mod, src);
    const rows = globalThis.document.getElementById('digrows');
    const [input] = allByClass(rows, 'dig-input');
    const text = dump(rows);
    if (input === undefined || input.value !== '') {
      console.warn('expected a blank Value input, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-hint').length !== 1 || allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected a hint with no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * The nested reference keeps the outer live value: Quad evaluated with
 * boolean carries it into Double, so the nested view specializes at once
 * instead of restarting from the bare name.
 * @returns {Promise<boolean>} True when the nested input inherits boolean.
 */
async function testNestedReferenceKeepsOuterValue() {
  const {mod, done} = await bootEditor('nested-outer');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAliasName(mod, src, 'Quad');
    const rows = globalThis.document.getElementById('digrows');
    const [outer] = allByClass(rows, 'dig-input');
    if (outer === undefined) {
      console.warn('expected a Quad input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    outer.value = 'boolean';
    outer.fire('input');
    await sleep(450);
    const boxes = allByClass(rows, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('Double'))
      .sort((left, right) => dump(left).length - dump(right).length);
    if (boxes.length === 0) {
      console.warn('expected a clickable inner Double, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    boxes[0].fire('click', {
      stopPropagation() {},
    });
    const [input] = allByClass(rows, 'dig-input');
    const text = dump(rows);
    if (input === undefined || input.value !== 'boolean') {
      console.warn('expected an inherited boolean input, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('Double<boolean> = [boolean, boolean]') === false) {
      console.warn('expected a nested readout, got: ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
