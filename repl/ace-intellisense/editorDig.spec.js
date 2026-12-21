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
 * the cursor, `execCommand('digType')` starts the dig, and the container's
 * `fire` dispatches a mouse event to the editor's listeners.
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
    // No wrapping and no folds: screen rows and columns are document ones.
    getScreenLength() {
      return editor.value.split('\n').length;
    },
    screenToDocumentPosition(row, column) {
      return {row, column};
    },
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
      fire(type, event) {
        for (const fn of containerListeners[type] ?? []) {
          fn(event);
        }
      },
      contains() {
        return false;
      },
    },
    renderer: {
      characterWidth: 10,
      screenToTextCoordinates() {
        return {row: 0, column: 0};
      },
      pixelToScreenCoordinates() {
        return {row: 0, column: 0, offsetX: 0};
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
 * Divides every timer delay while an editor is booted. The editor's input
 * debounce and the spec's own settle sleeps shrink by the same factor, so
 * their order (debounce fires before the sleep ends) is unchanged while the
 * suite stops spending real seconds waiting.
 */
const timeScale = 50;
/**
 * One registry for the lib files of every boot: each fresh editor builds its
 * own language service, and the shared registry hands it the already parsed
 * libs instead of parsing the same unchanged texts again.
 */
const libRegistry = ts.createDocumentRegistry();
/**
 * Registry methods whose first argument names the document they touch.
 */
const documentMethods = new Set([
  'acquireDocument',
  'acquireDocumentWithKey',
  'updateDocument',
  'updateDocumentWithKey',
  'releaseDocument',
  'releaseDocumentWithKey',
]);
/**
 * Builds a registry that shares only lib files across boots. Every boot
 * names its document `code.ts` and restarts its version counter, and a
 * registry reuses a cached tree whenever name and version match, so a shared
 * entry would hand one test the source of an earlier one. The demo document
 * therefore lives in a registry private to the boot.
 * @returns {object} The routing document registry.
 */
function libSharingRegistry() {
  const ownRegistry = ts.createDocumentRegistry();
  return new Proxy(ownRegistry, {
    get(target, name) {
      if (!documentMethods.has(name)) {
        return target[name];
      }
      return (fileName, ...rest) => {
        const isLib = /(^|\/)lib\.[^/]*\.d\.ts$/.test(fileName);
        const registry = isLib ? libRegistry : ownRegistry;
        return registry[name](fileName, ...rest);
      };
    },
  });
}
/**
 * The TypeScript module the editor sees: identical, except that new
 * language services reuse the lib files parsed by earlier boots.
 */
const sharedRegistryTs = {
  ...ts,
  createLanguageService(host) {
    return ts.createLanguageService(host, libSharingRegistry());
  },
};
/**
 * Boots a fresh `editor.js` under the fake browser: the TypeScript module
 * loads through a data URL shim because node cannot run the UMD bundle the
 * browser global path expects, and the query tag keeps each boot isolated.
 * The boot file defaults to the tiny `code-errors.ts`, because every test
 * replaces the text with `setValue` anyway, and the default demo costs
 * seconds of type checking per boot for a document nobody reads. The boot
 * file's extension picks the language for good, so JSDoc journeys boot on
 * a `.js` file.
 * @param {string} tag - The cache-busting tag.
 * @param {string} [codeFile] - The boot file under `code/`.
 * @returns {Promise<{mod: object, done: Function}>} Editor module plus restore.
 */
async function bootEditor(tag, codeFile = 'code-errors.ts') {
  const restoreBrowser = installFakeBrowser();
  const savedFetch = globalThis.fetch;
  const savedAce = globalThis.ace;
  const savedSetTimeout = globalThis.setTimeout;
  globalThis.fetch = stubFetch;
  globalThis.ace = createFakeAce();
  globalThis.window.__ts = sharedRegistryTs;
  globalThis.setTimeout = (callback, delay = 0, ...args) => {
    return savedSetTimeout(callback, delay / timeScale, ...args);
  };
  // The tag keeps the shim itself distinct per boot, because node caches
  // data URL imports and a cached shim would skip repopulating exports.
  const shim = 'data:text/javascript,window.module.exports=window.__ts;//' + tag;
  globalThis.location.search = '?code=' + codeFile + '&ts=' + encodeURIComponent(shim);
  const mod = await import('./editor.js?case=' + tag);
  return {
    mod,
    done() {
      globalThis.setTimeout = savedSetTimeout;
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
 * The variadic alias offers its input and specializes through the spread:
 * Triple spreads a generic reference, so the hovered type links no
 * holder, yet typing boolean must still evaluate to three members.
 * @returns {Promise<boolean>} True when Triple specializes live.
 */
async function testTripleAbstractInputSpecializes() {
  const {mod, done} = await bootEditor('triple');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Triple');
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
export const tests = [testAbstractGenericInputRenders, testLiveInputSpecializes, testTripleAbstractInputSpecializes, testNestedReferenceBlanksUnboundInput, testNestedReferenceKeepsOuterValue, testDSDFPartialFillWaitsThenSpecializes, testPartialTodoPreviewStaysOnOwnDecl, testJsonRendersNamedCycle, testRecursiveInputNamesCycle, testHeadInfersFromTuple, testIsTitleResolvesConditional, testGreetBuildsTemplateLiteral, testBoxedPrefillsConstraint, testTodoKeysListsMembers, testRoPairKeepsReadonlyHeader, testStringifyShowsSignature, testTodoTitleOrDoneMergesMembers, testTitleOfResolvesToString, testIndexedAliasNameShowsOwnDecl, testVariableDigsItsAnnotation, testPartialVariableOpensItsAlias, testIsTitleVariableHeaderFollowsInput, testGenericAnnotatedVariableKeepsArgument, testNarrowedUseKeepsNarrowedType, testInterfaceNameShowsOwnDecl, testInterfaceReferenceShowsInterface, testCallShowsCalleeDecl, testFlipShowsTwoInputs, testFlippedTodoDoneShowsSides, testNestedBoxDevelopsInPlace, testTemplateBoxSpecializesToBoundValue, testNestedDoubleValuePrefillsTitle, testNestedEditKeepsParentFormula, testNamedBoxDrillsOn, testDevelopedPickSideKeepsObjectSide, testCollapsedSideRestoresFormula, testDevelopedTitleDrillsToProperty, testDevelopedSideSurvivesCrumbs, testPushCutsForwardCrumbs, testCrumbKeepsTypedInput, testPickBoxDevelopsSideInPlace, testLookThroughBoxOpensHolder, testTypeHeaderParameterFocusesInput, testVariadicReferenceKeepsWrittenInputs, testPartialBoxKeepsWrittenInput, testPartialReferenceKeepsWrittenInput, testKeyofReferenceKeepsOperatorAndKeys, testPartialAliasNameShowsNoInputs, testJsdocFlipBoxKeepsBothInputs, testJsdocFlipInputsSpecialize, testJsdocCommaTemplateInputsSpecialize, testJsdocGreetSpecializes, testJsdocGreetReportsConstraint, testFlipBodyBoxEvaluatesInputs, testJsdocFlipBodyBoxEvaluatesInputs, testRejectedValueKeepsBoxDrill, testJsdocRejectedAnnotationShowsValueType, testJsdocDeliberateAnyStaysAny, testCrumbBackAfterProbeKeepsArraySpelling, testLiveRowOpensWithProbeChecker, testLiveHeaderTokenOpensWithProbeChecker, testAbstractRowOpensWithEntryChecker];
export {bootEditor, allByClass, createFakeAce, sleep};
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
    digDeclarationName(mod, src, 'Quad');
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
/**
 * Wakes an alias through its declaration line: finds the non-comment line
 * declaring the name with or without parameters and digs the name itself,
 * because fixture comments name the aliases too and must never aim the cursor.
 * @param {object} mod - The booted editor module.
 * @param {string} src - The demo source.
 * @param {string} name - The alias name.
 * @returns {void} Nothing.
 */
function digDeclarationName(mod, src, name) {
  const lines = src.split('\n');
  const line = lines.findIndex((text) => {
    if (text.trimStart().startsWith('//')) {
      return false;
    }
    const at = text.indexOf('type ' + name);
    if (at === -1) {
      return false;
    }
    const after = text[at + 'type '.length + name.length];
    return after === '<' || after === ' ' || after === '=';
  });
  mod.editor.setValue(src);
  mod.editor.selection.moveTo(line, lines[line].indexOf(name) + 1);
  mod.editor.execCommand('digType');
}
/**
 * Wakes an annotation use site: finds the non-comment line holding the
 * marker and digs the referenced name inside it.
 * @param {object} mod - The booted editor module.
 * @param {string} src - The demo source.
 * @param {string} marker - The line text holding the use site.
 * @param {string} name - The referenced name to dig.
 * @returns {void} Nothing.
 */
function digAnnotation(mod, src, marker, name) {
  const lines = src.split('\n');
  const line = lines.findIndex((text) => {
    return text.trimStart().startsWith('//') === false && text.includes(marker);
  });
  mod.editor.setValue(src);
  mod.editor.selection.moveTo(line, lines[line].indexOf(name) + 1);
  mod.editor.execCommand('digType');
}
/**
 * Types into every live input and waits past the debounce, because the
 * journeys below share the same fill and settle rhythm.
 * @param {Array} inputs - The input nodes in document order.
 * @param {Array<string>} values - One value per input, positionally.
 * @returns {Promise<void>} Nothing.
 */
async function fillInputs(inputs, values) {
  values.forEach((value, index) => {
    inputs[index].value = value;
    inputs[index].fire('input');
  });
  await sleep(500);
}
/**
 * A half-filled DSDF waits instead of probing: Second alone must show the
 * hint with no checker syntax error, and filling First too must evaluate
 * both spreads with the fixed keyof tail surviving.
 * @returns {Promise<boolean>} True when the partial fill waits and the full fill reads out.
 */
async function testDSDFPartialFillWaitsThenSpecializes() {
  const {mod, done} = await bootEditor('dsdf-partial');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'DSDF');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 2) {
      console.warn('expected First and Second inputs, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    await fillInputs([inputs[1]], ['number']);
    const waiting = dump(rows);
    if (allByClass(rows, 'dig-hint').length !== 1 || allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected a patient hint, got: ' + waiting.slice(0, 500));
      return false;
    }
    await fillInputs([inputs[0]], ['string']);
    const text = dump(rows);
    if (text.includes('DSDF<string, number> = [number, number, keyof Todo, keyof Todo]') === false) {
      console.warn('expected the DSDF readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0 || text.includes('element3:') === false) {
      console.warn('expected four live members, got: ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Digging partial through its own alias keeps the user's line with no
 * Inputs: PartialTodo declares no parameters, so the preview shows the
 * PartialTodo declaration with its Reveal jump instead of the lib Partial
 * source, and the Final Type is the evaluated Partial<Todo> shape. The
 * Partial<Todo> box in the preview is the way to the T input.
 * @returns {Promise<boolean>} True when the preview stays local and plain.
 */
async function testPartialTodoPreviewStaysOnOwnDecl() {
  const {mod, done} = await bootEditor('partial-preview');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const partial:', 'PartialTodo');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('type PartialTodo = Partial<Todo>;') === false) {
      console.warn('expected the own-alias preview, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-reveal').length !== 1 || text.includes('lib.es5.d.ts')) {
      console.warn('expected a local Reveal instead of a lib origin, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-input').length !== 0) {
      console.warn('expected no inputs for the bare alias, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('title') === false || text.includes('completed') === false) {
      console.warn('expected the evaluated Partial shape, got: ' + text.slice(0, 800));
      return false;
    }
    const boxes = allByClass(rows, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('Partial<Todo>'));
    if (boxes.length === 0) {
      console.warn('expected a clickable Partial<Todo> box, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * The recursive Json alias renders instead of hanging: the union header
 * names the Json[] cycle and every member gets its row.
 * @returns {Promise<boolean>} True when Json digs finite with named members.
 */
async function testJsonRendersNamedCycle() {
  const {mod, done} = await bootEditor('json-cycle');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const json:', 'Json');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('Json[]') === false || allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected the named cycle, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-row').length < 5) {
      console.warn('expected one row per member, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A recursive type as a live input stays a readout: Double with Json must
 * print Double<Json> = [Json, Json] instead of overflowing the expansion.
 * @returns {Promise<boolean>} True when the recursive input evaluates.
 */
async function testRecursiveInputNamesCycle() {
  const {mod, done} = await bootEditor('json-input');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Double');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 1) {
      console.warn('expected one Value input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    await fillInputs(inputs, ['Json']);
    const text = dump(rows);
    if (text.includes('Double<Json> = [Json, Json]') === false) {
      console.warn('expected the named readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Head infers through the conditional: the Values input prefills the
 * unknown[] constraint, and a tuple value resolves to its first element.
 * @returns {Promise<boolean>} True when Head<[string, number]> is string.
 */
async function testHeadInfersFromTuple() {
  const {mod, done} = await bootEditor('head-infer');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Head');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 1 || inputs[0].value !== 'unknown[]') {
      console.warn('expected the constraint prefill, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    await fillInputs(inputs, ['[string, number]']);
    const text = dump(rows);
    if (text.includes('Head<[string, number]> = string') === false) {
      console.warn('expected the inferred readout, got: ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * IsTitle resolves the conditional over indexed access: string extends
 * Todo["title"] is true.
 * @returns {Promise<boolean>} True when IsTitle<string> is true.
 */
async function testIsTitleResolvesConditional() {
  const {mod, done} = await bootEditor('istitle-true');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'IsTitle');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 1) {
      console.warn('expected one Value input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    await fillInputs(inputs, ['string']);
    const text = dump(rows);
    if (text.includes('IsTitle<string> = true') === false) {
      console.warn('expected the true readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Greet builds the template literal: the Name input prefills string and a
 * literal value renders the greeted text.
 * @returns {Promise<boolean>} True when Greet<"Bob"> reads hello Bob.
 */
async function testGreetBuildsTemplateLiteral() {
  const {mod, done} = await bootEditor('greet-tpl');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Greet');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 1 || inputs[0].value !== 'string') {
      console.warn('expected the string prefill, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    await fillInputs(inputs, ['"Bob"']);
    const text = dump(rows);
    if (text.includes('Greet<"Bob"> = "hello Bob"') === false) {
      console.warn('expected the greeted readout, got: ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Boxed evaluates through its constraint prefill at once: Value starts as
 * string, so the abstract view already reads Boxed<string>.
 * @returns {Promise<boolean>} True when the prefilled view evaluates.
 */
async function testBoxedPrefillsConstraint() {
  const {mod, done} = await bootEditor('boxed-default');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Boxed');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('Boxed<string> = { value: string; }') === false) {
      console.warn('expected the prefilled readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0 || text.includes('value: string') === false) {
      console.warn('expected the value row, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * TodoKeys lists the keys with no inputs: a keyof alias takes no
 * parameters, so the view is all members and no Inputs section.
 * @returns {Promise<boolean>} True when the three keys render member rows.
 */
async function testTodoKeysListsMembers() {
  const {mod, done} = await bootEditor('keys-members');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoKeys');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (allByClass(rows, 'dig-input').length !== 0) {
      console.warn('expected no inputs, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('"title"') === false || text.includes('"completed"') === false || text.includes('"description"') === false) {
      console.warn('expected all three keys, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * RoPair keeps readonly in the Type headline: the declaration spells it
 * too, so the test reads the headline node to prove the header kept it.
 * @returns {Promise<boolean>} True when the headline opens with readonly.
 */
async function testRoPairKeepsReadonlyHeader() {
  const {mod, done} = await bootEditor('ro-readonly');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'RoPair');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    const text = header === undefined ? '' : dump(header);
    if (text.startsWith('readonly [') === false) {
      console.warn('expected the readonly headline, got: ' + text.slice(0, 300));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Stringify shows the call shape: the abstract view carries the argument
 * and the return, and a number value specializes the signature.
 * @returns {Promise<boolean>} True when the signature specializes.
 */
async function testStringifyShowsSignature() {
  const {mod, done} = await bootEditor('stringify-sig');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Stringify');
    const rows = globalThis.document.getElementById('digrows');
    const opened = dump(rows);
    if (opened.includes('return: string') === false) {
      console.warn('expected the return row, got: ' + opened.slice(0, 500));
      return false;
    }
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 1) {
      console.warn('expected one Value input, got: ' + opened.slice(0, 500));
      return false;
    }
    await fillInputs(inputs, ['number']);
    const text = dump(rows);
    if (text.includes('Stringify<number> = (value: number) => string') === false) {
      console.warn('expected the specialized signature, got: ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * The intersection keeps both sides: Pick's member and the object member
 * each get their row instead of collapsing to one side.
 * @returns {Promise<boolean>} True when both members render.
 */
async function testTodoTitleOrDoneMergesMembers() {
  const {mod, done} = await bootEditor('both-sides');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoTitleOrDone');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (allByClass(rows, 'dig-row').length !== 2) {
      console.warn('expected two member rows, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('Pick<Todo, "title">') === false || text.includes('{completed: boolean}') === false) {
      console.warn('expected both sides, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * TitleOf resolves through indexed access to string: the header is the
 * resolved shape with its clickable members, not a crash on the
 * symbol-less node.
 * @returns {Promise<boolean>} True when string members render.
 */
async function testTitleOfResolvesToString() {
  const {mod, done} = await bootEditor('titleof-string');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const titleOf:', 'TitleOf');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('charAt: (pos: number) => string') === false) {
      console.warn('expected string members, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * An indexed alias name keeps its own declaration: digging TitleOf in
 * `type TitleOf = Todo["title"]` shows the user's own line as the clicked
 * type, because the evaluated string carries no handle and the fallback
 * entry used to drop the alias symbol entirely.
 * @returns {Promise<boolean>} True when the own declaration renders.
 */
async function testIndexedAliasNameShowsOwnDecl() {
  const {mod, done} = await bootEditor('indexed-alias-name');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TitleOf');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('type TitleOf = Todo["title"];') === false) {
      console.warn('expected the own declaration, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A variable digs as its annotation: digging head in
 * `const head: Head<[string, number]>` opens Head with the written
 * `[string, number]` in its input, the same view as clicking the
 * annotation, because the evaluated string alone names nothing and a
 * JavaScript variable's own line never shows its `@type` anyway.
 * @returns {Promise<boolean>} True when Head opens with the written input.
 */
async function testVariableDigsItsAnnotation() {
  const {mod, done} = await bootEditor('variable-digs-annotation');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const head:', 'head');
    const rows = globalThis.document.getElementById('digrows');
    const [preview] = allByClass(rows, 'dig-preview');
    const inputs = allByClass(rows, 'dig-input').map((input) => input.value);
    const ok = (
      dump(preview).startsWith('type Head<') &&
      JSON.stringify(inputs) === JSON.stringify(['[string, number]']) &&
      allByClass(rows, 'dig-error').length === 0
    );
    if (!ok) {
      console.warn('expected Head with its written input, got: ' + dump(rows).slice(0, 500));
    }
    return ok;
  } finally {
    done();
  }
}
/**
 * Digs the partial variable of one demo and reads the header, the preview
 * and the inputs, because the journeys below differ only in the language.
 * @param {string} codeFile - The demo file, deciding the language.
 * @param {string} marker - The line text holding the variable name.
 * @returns {Promise<{header: string, preview: string, inputs: number}>} The view.
 */
async function digPartialVariable(codeFile, marker) {
  const {mod, done} = await bootEditor('partial-variable-' + codeFile + marker.replace(/\W/g, ''), codeFile);
  try {
    const src = fs.readFileSync(path.join(here, 'code', codeFile), 'utf8');
    digAnnotation(mod, src, marker, 'partial');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    const [preview] = allByClass(rows, 'dig-preview');
    const inputs = allByClass(rows, 'dig-input').length;
    return {header: dump(header), preview: dump(preview), inputs};
  } finally {
    done();
  }
}
/**
 * Digs the isTitle variable of one demo, then types 123 into the Value
 * input and finally clears it, reading the Final Type after each step.
 * @param {string} codeFile - The demo file, deciding the language.
 * @param {string} marker - The line text holding the variable name.
 * @returns {Promise<{opened: string, typed: string, cleared: string}>} The headers.
 */
async function isTitleHeaders(codeFile, marker) {
  const {mod, done} = await bootEditor('istitle-variable-' + codeFile + marker.replace(/\W/g, ''), codeFile);
  try {
    const src = fs.readFileSync(path.join(here, 'code', codeFile), 'utf8');
    digAnnotation(mod, src, marker, 'isTitle');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    const opened = dump(header);
    const inputs = allByClass(rows, 'dig-input');
    await fillInputs(inputs, ['123']);
    const typed = dump(header);
    await fillInputs(inputs, ['']);
    const cleared = dump(header);
    return {opened, typed, cleared};
  } finally {
    done();
  }
}
/**
 * The Final Type of the isTitle variable follows its Value input in both
 * languages: IsTitle<string> opens as true, typing 123 turns it false, and
 * clearing the input brings the opening true back. IsTitle<string> resolves
 * to the bare literal true, which keeps no alias to build header tokens
 * from, and the live probe used to rewrite only token headers, so the
 * readout below said false while the header stayed true.
 * @returns {Promise<boolean>} True when every spot follows its input.
 */
async function testIsTitleVariableHeaderFollowsInput() {
  // The boots share one fake browser, so they run one after another.
  const tsDeclaration = await isTitleHeaders('code-00.ts', 'const isTitle');
  const jsDeclaration = await isTitleHeaders('code-00.js', 'const isTitle');
  const jsUse = await isTitleHeaders('code-00.js', 'isTitle;');
  const views = [tsDeclaration, jsDeclaration, jsUse];
  const wrong = views.filter((view) => {
    return view.opened !== 'true' || view.typed !== 'false' || view.cleared !== 'true';
  });
  if (wrong.length > 0) {
    console.warn('expected true, false, true everywhere, got: ' + JSON.stringify(wrong));
    return false;
  }
  return true;
}
/**
 * The partial variable opens PartialTodo in both languages, on its
 * declaration line and on its use line: the members as Final Type and the
 * PartialTodo declaration as Clicked Type with no Inputs. The quick info
 * spells the type as Partial<Todo>, and resolving that Partial name opened
 * the abstract Partial<T> with a blank input, losing Todo and the alias.
 * @returns {Promise<boolean>} True when every spot opens PartialTodo.
 */
async function testPartialVariableOpensItsAlias() {
  const members = '{\n  title?: string | undefined;\n  description?: string | undefined;\n  completed?: boolean | undefined;\n}';
  const aliasLine = 'type PartialTodo = Partial<Todo>;';
  const typedefLine = '@typedef {Partial<Todo>} PartialTodo';
  // The boots share one fake browser, so they run one after another.
  const tsDeclaration = await digPartialVariable('code-00.ts', 'const partial');
  const tsUse = await digPartialVariable('code-00.ts', 'partial;');
  const jsDeclaration = await digPartialVariable('code-00.js', 'const partial');
  const jsUse = await digPartialVariable('code-00.js', 'partial;');
  const checks = [
    [tsDeclaration, aliasLine],
    [tsUse, aliasLine],
    [jsDeclaration, typedefLine],
    [jsUse, typedefLine],
  ];
  const wrong = checks.filter(([view, declaration]) => {
    return view.header !== members || view.preview !== declaration || view.inputs !== 0;
  });
  if (wrong.length > 0) {
    console.warn('expected PartialTodo everywhere, got: ' + JSON.stringify(wrong));
    return false;
  }
  return true;
}
/**
 * A variable annotated with a generic instance keeps the written argument:
 * digging direct in `const direct: Partial<Todo>` opens Partial with Todo
 * in its input, as clicking the annotation does, instead of a blank T.
 * @returns {Promise<boolean>} True when the input carries Todo.
 */
async function testGenericAnnotatedVariableKeepsArgument() {
  const {mod, done} = await bootEditor('generic-annotated-variable');
  try {
    const src = `interface Todo {
  title: string;
}
const direct: Partial<Todo> = {};`;
    digAnnotation(mod, src, 'const direct', 'direct');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input').map((input) => input.value);
    if (JSON.stringify(inputs) !== JSON.stringify(['Todo'])) {
      console.warn('expected the Todo input, got: ' + dump(rows).slice(0, 400));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A use site narrowed by control flow keeps its narrowed type: caption is
 * declared Maybe but reads string below its initializer, so digging the
 * use shows string, not the declared union.
 * @returns {Promise<boolean>} True when the narrowed type stays.
 */
async function testNarrowedUseKeepsNarrowedType() {
  const {mod, done} = await bootEditor('narrowed-use');
  try {
    const src = `type Maybe = string | null;
const caption: Maybe = "a";
caption.length;`;
    digAnnotation(mod, src, 'caption.length', 'caption');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    if (dump(header) !== 'string') {
      console.warn('expected the narrowed string, got: ' + dump(rows).slice(0, 300));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * An interface name previews its own line: digging Todo in
 * `interface Todo` shows the interface declaration as the clicked type,
 * because a parameterless interface takes the same symbol-less fallback as
 * any other handle the evaluated type cannot name.
 * @returns {Promise<boolean>} True when the interface line renders.
 */
async function testInterfaceNameShowsOwnDecl() {
  const {mod, done} = await bootEditor('interface-name-decl');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'interface Todo', 'Todo');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('interface Todo {') === false) {
      console.warn('expected the interface line, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * An interface reference previews the interface: digging Todo in
 * `const spare: Todo` shows the interface declaration as the clicked type,
 * because the plain reference entry used to drop the viewed handle.
 * @returns {Promise<boolean>} True when the interface line renders.
 */
async function testInterfaceReferenceShowsInterface() {
  const {mod, done} = await bootEditor('interface-reference');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const spare: Todo =', 'Todo');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('interface Todo {') === false) {
      console.warn('expected the interface line, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A call previews its callee: digging stringify in `stringify(42)` shows
 * the variable line behind the signature as the clicked type, because the
 * return type alone names no declaration.
 * @returns {Promise<boolean>} True when the callee line renders.
 */
async function testCallShowsCalleeDecl() {
  const {mod, done} = await bootEditor('call-callee');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const loud = stringify', 'stringify');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (text.includes('stringify: Stringify<number> = (value) => String(value)') === false) {
      console.warn('expected the callee line, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Flip opens two live inputs: digging the Flip name shows blank A and B
 * inputs, and filling them specializes the readout, because each hierarchy
 * level owns its own flat input record.
 * @returns {Promise<boolean>} True when both inputs specialize the readout.
 */
async function testFlipShowsTwoInputs() {
  const {mod, done} = await bootEditor('flip-two-inputs');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Flip');
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 2 || inputs[0].value !== '' || inputs[1].value !== '') {
      console.warn('expected two blank Flip inputs, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    inputs[0].value = 'Todo';
    inputs[0].fire('input');
    inputs[1].value = 'DoubleValue<"title">';
    inputs[1].fire('input');
    await sleep(450);
    const text = dump(rows);
    if (text.includes('Flip<Todo, DoubleValue<"title">>') === false) {
      console.warn('expected the specialized readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * The flipped intersection keeps both sides: digging FlippedTodoDone shows
 * the Flip side and the object side as member rows under the written
 * formula, because hierarchy levels below the formula stay navigable.
 * @returns {Promise<boolean>} True when both sides render.
 */
async function testFlippedTodoDoneShowsSides() {
  const {mod, done} = await bootEditor('flipped-sides');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'FlippedTodoDone');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    if (allByClass(rows, 'dig-row').length !== 2) {
      console.warn('expected two member rows, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('Flip<Todo, DoubleValue<"title">>') === false || text.includes('{completed: boolean}') === false) {
      console.warn('expected both sides, got: ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A nested box develops in place: clicking the inner DoubleValue box inside
 * the FlippedTodoDone formula expands just that box while the sibling and
 * the outer formula stay written, because drilling away destroys the view
 * the click came from.
 * @returns {Promise<boolean>} True when the nested box develops without pushing.
 */
async function testNestedBoxDevelopsInPlace() {
  const {mod, done} = await bootEditor('nested-develops');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'FlippedTodoDone');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [header] = allByClass(rows, 'dig-header');
    // The shortest match is the inner box: the outer Flip side box contains
    // the same text and would develop the whole member instead.
    const boxes = allByClass(header, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('DoubleValue'))
      .sort((left, right) => dump(left).length - dump(right).length);
    if (boxes.length === 0) {
      console.warn('expected a nested DoubleValue box, got: ' + dump(header).slice(0, 500));
      return false;
    }
    boxes[0].fire('click', {
      stopPropagation() {},
    });
    if (allByClass(trail, 'crumb').length !== 1) {
      console.warn('expected no drill, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const [developed] = allByClass(rows, 'dig-header');
    const text = dump(developed);
    if (text.includes('["title", "title"]') === false || text.includes('Flip<Todo,') === false) {
      console.warn('expected the developed box inside its formula, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('{completed: boolean}') === false) {
      console.warn('expected the sibling to stay written, got: ' + text.slice(0, 500));
      return false;
    }
    if (dump(rows).includes('type FlippedTodoDone = Flip<Todo, DoubleValue<"title">> & {completed: boolean};') === false) {
      console.warn('expected the full type to survive, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A preview template specializes with the enclosing inputs: clicking
 * `hello ${Name}` in the Greet preview evaluates to "hello Bob" when the
 * view binds Name, because the declaration alone leaves every placeholder
 * bare.
 * @returns {Promise<boolean>} True when the template evaluates in place.
 */
async function testTemplateBoxSpecializesToBoundValue() {
  const {mod, done} = await bootEditor('template-bound');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const greet:', 'Greet');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [preview] = allByClass(rows, 'dig-preview');
    const [template] = allByClass(preview, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('hello'));
    if (template === undefined) {
      console.warn('expected a clickable template box, got: ' + dump(preview ?? rows).slice(0, 500));
      return false;
    }
    template.fire('click', {
      stopPropagation() {},
    });
    if (allByClass(trail, 'crumb').length !== 2) {
      console.warn('expected a specialized crumb, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const [header] = allByClass(rows, 'dig-header');
    if (dump(header).includes('"hello Bob"') === false) {
      console.warn('expected the evaluated template, got: ' + dump(header).slice(0, 500));
      return false;
    }
    if (dump(rows).includes('type Greet<Name extends string>') === false) {
      console.warn('expected the Greet declaration, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * The developed box drills back to its input view: clicking the developed
 * DoubleValue box opens one A input prefilled with "title", because the
 * developed wrapper keeps the origin handle instead of becoming dead text.
 * @returns {Promise<boolean>} True when the wrapper drills to the prefilled input.
 */
async function testNestedDoubleValuePrefillsTitle() {
  const {mod, done} = await bootEditor('nested-prefill');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'FlippedTodoDone');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [header] = allByClass(rows, 'dig-header');
    // The shortest match is the inner box: the outer Flip side box contains
    // the same text and would develop the whole member instead.
    const boxes = allByClass(header, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('DoubleValue'))
      .sort((left, right) => dump(left).length - dump(right).length);
    if (boxes.length === 0) {
      console.warn('expected a nested DoubleValue box, got: ' + dump(header).slice(0, 500));
      return false;
    }
    boxes[0].fire('click', {
      stopPropagation() {},
    });
    if (allByClass(trail, 'crumb').length !== 1) {
      console.warn('expected the develop step to stay put, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    // The developed wrapper drills back to the input view: developing keeps
    // the formula, and the wrapper keeps the origin handle for the drill.
    const [developed] = allByClass(rows, 'dig-header');
    const [wrapper] = allByClass(developed, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('["title"'));
    if (wrapper === undefined) {
      console.warn('expected a developed wrapper box, got: ' + dump(developed).slice(0, 500));
      return false;
    }
    wrapper.fire('click', {
      stopPropagation() {},
    });
    if (allByClass(trail, 'crumb').length !== 2) {
      console.warn('expected a nested crumb, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const [input] = allByClass(rows, 'dig-input');
    if (input === undefined || input.value !== '"title"') {
      console.warn('expected a prefilled title input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A nested edit leaves the parent expansion alone: developing the nested
 * box, drilling through its wrapper, and typing in the input specializes
 * the nested readout, and going back shows the developed parent formula,
 * because the entry owns its expansion list across crumbs.
 * @returns {Promise<boolean>} True when the developed parent survives.
 */
async function testNestedEditKeepsParentFormula() {
  const {mod, done} = await bootEditor('nested-parent-formula');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'FlippedTodoDone');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [header] = allByClass(rows, 'dig-header');
    const boxes = allByClass(header, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('DoubleValue'))
      .sort((left, right) => dump(left).length - dump(right).length);
    if (boxes.length === 0) {
      console.warn('expected a nested DoubleValue box, got: ' + dump(header).slice(0, 500));
      return false;
    }
    boxes[0].fire('click', {
      stopPropagation() {},
    });
    const [developed] = allByClass(rows, 'dig-header');
    const [wrapper] = allByClass(developed, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('["title"'));
    if (wrapper === undefined) {
      console.warn('expected a developed wrapper box, got: ' + dump(developed).slice(0, 500));
      return false;
    }
    wrapper.fire('click', {
      stopPropagation() {},
    });
    const [input] = allByClass(rows, 'dig-input');
    if (input === undefined) {
      console.warn('expected a nested input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    input.value = '"completed"';
    input.fire('input');
    await sleep(450);
    if (dump(rows).includes('DoubleValue<"completed">') === false) {
      console.warn('expected the nested readout, got: ' + dump(rows).slice(0, 800));
      return false;
    }
    const [first] = allByClass(trail, 'crumb');
    first.fire('click');
    const [back] = allByClass(rows, 'dig-header');
    if (dump(back).includes('["title", "title"]') === false) {
      console.warn('expected the developed parent back, got: ' + dump(back).slice(0, 500));
      return false;
    }
    if (dump(rows).includes('type FlippedTodoDone = Flip<Todo, DoubleValue<"title">> & {completed: boolean};') === false) {
      console.warn('expected the full type to survive, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A named box drills instead of developing: clicking the inner Todo box in
 * the FlippedTodoDone formula pushes the interface view, because developing
 * spells the same text and the box only develops when the expansion changes
 * what the formula shows.
 * @returns {Promise<boolean>} True when the Todo click drills.
 */
async function testNamedBoxDrillsOn() {
  const {mod, done} = await bootEditor('named-drills');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'FlippedTodoDone');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [header] = allByClass(rows, 'dig-header');
    const [todo] = allByClass(header, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node) === 'Todo');
    if (todo === undefined) {
      console.warn('expected a clickable Todo box, got: ' + dump(header).slice(0, 500));
      return false;
    }
    todo.fire('click', {
      stopPropagation() {},
    });
    if (allByClass(trail, 'crumb').length !== 2) {
      console.warn('expected the drill to push, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    if (dump(rows).includes('interface Todo {') === false) {
      console.warn('expected the interface view, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A developed side keeps its sibling: expanding the Pick side of
 * TodoTitleOrDone renders `{ title: string; }` in place while the object
 * side stays on its written formula, because developing one member must
 * never collapse the other. Only the Pick side offers a toggle: the written
 * object literal develops to itself, so a toggle there would change nothing.
 * @returns {Promise<boolean>} True when the Pick side develops in place.
 */
async function testDevelopedPickSideKeepsObjectSide() {
  const {mod, done} = await bootEditor('develop-pick-side');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoTitleOrDone');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    if (header === undefined || dump(header).includes('title: string') === true) {
      console.warn('expected the undeveloped formula first, got: ' + dump(header ?? rows).slice(0, 500));
      return false;
    }
    const toggles = allByClass(rows, 'dig-toggle');
    if (toggles.length !== 1) {
      console.warn('expected one toggle on the Pick side, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    toggles[0].fire('click', {
      stopPropagation() {},
    });
    const [developed] = allByClass(rows, 'dig-header');
    const text = dump(developed);
    if (text.includes('title: string') === false) {
      console.warn('expected the developed Pick side, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('{completed: boolean}') === false) {
      console.warn('expected the object side to stay written, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('Pick<Todo, "title">') === true) {
      console.warn('expected the Pick formula to be replaced, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Collapsing restores the formula: toggling the developed Pick side again
 * shows the written intersection, because expansion is view state the user
 * can always undo.
 * @returns {Promise<boolean>} True when the formula returns.
 */
async function testCollapsedSideRestoresFormula() {
  const {mod, done} = await bootEditor('collapse-pick-side');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoTitleOrDone');
    const rows = globalThis.document.getElementById('digrows');
    const [toggle] = allByClass(rows, 'dig-toggle');
    if (toggle === undefined) {
      console.warn('expected a side toggle, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    toggle.fire('click', {
      stopPropagation() {},
    });
    const [open] = allByClass(rows, 'dig-toggle-open');
    if (open === undefined) {
      console.warn('expected an open toggle, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    open.fire('click', {
      stopPropagation() {},
    });
    const [header] = allByClass(rows, 'dig-header');
    const text = dump(header);
    if (text.includes('title: string') === true) {
      console.warn('expected no developed side left, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('Pick<Todo, "title"> & {completed: boolean}') === false) {
      console.warn('expected the written formula back, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A developed member still drills: clicking title inside the developed
 * Pick side lands on the property dig, because developing only changes the
 * spelling while every token keeps its target.
 * @returns {Promise<boolean>} True when the developed title drills down.
 */
async function testDevelopedTitleDrillsToProperty() {
  const {mod, done} = await bootEditor('develop-then-drill');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoTitleOrDone');
    const rows = globalThis.document.getElementById('digrows');
    const [toggle] = allByClass(rows, 'dig-toggle');
    if (toggle === undefined) {
      console.warn('expected a side toggle, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    toggle.fire('click', {
      stopPropagation() {},
    });
    const [header] = allByClass(rows, 'dig-header');
    const [title] = allByClass(header, 'dig-token').filter((node) => {
      return typeof node.onclick === 'function' && dump(node) === 'title';
    });
    if (title === undefined) {
      console.warn('expected a clickable developed title, got: ' + dump(header).slice(0, 500));
      return false;
    }
    title.fire('click');
    const trail = globalThis.document.getElementById('digtrail');
    if (allByClass(trail, 'crumb').length !== 2) {
      console.warn('expected a drilled crumb, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const [landed] = allByClass(rows, 'dig-header');
    if (dump(landed).includes('title: string') === false) {
      console.warn('expected the property view, got: ' + dump(landed).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A dig from an earlier crumb replaces the way forward: drilling into the
 * Pick side, going back to the first crumb and drilling into the object
 * side leaves two crumbs, the second naming the object side, because the
 * trail records one path and the old forward crumb belongs to another.
 * @returns {Promise<boolean>} True when the forward crumb is cut.
 */
async function testPushCutsForwardCrumbs() {
  const {mod, done} = await bootEditor('push-cuts-forward');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoTitleOrDone');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const memberRow = (text) => {
      return allByClass(rows, 'dig-row').find((node) => dump(node).includes(text));
    };
    const pick = memberRow('Pick<Todo, "title">');
    if (pick === undefined) {
      console.warn('expected the Pick member row, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    pick.fire('click');
    const [first] = allByClass(trail, 'crumb');
    first.fire('click');
    const object = memberRow('completed: boolean');
    if (object === undefined) {
      console.warn('expected the object member row, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    object.fire('click');
    const crumbs = allByClass(trail, 'crumb');
    const separators = allByClass(trail, 'crumb-separator');
    const labels = crumbs.map((crumb) => dump(crumb));
    if (
      crumbs.length !== 2 ||
      separators.length !== 1 ||
      labels[1].includes('completed') === false ||
      crumbs[1].className !== 'crumb active'
    ) {
      console.warn('expected the object crumb to replace the Pick crumb, got: ' + labels.join(' | '));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A crumb keeps its view as the reader left it: typing 123 into the Double
 * input, drilling into a live row and coming back shows the very same
 * input holding 123 and the Double<123> readout at once, because the input
 * element is the only copy of what was typed and the crumb keeps it.
 * @returns {Promise<boolean>} True when the typed input survives the round trip.
 */
async function testCrumbKeepsTypedInput() {
  const {mod, done} = await bootEditor('crumb-keeps-input');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Double');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [input] = allByClass(rows, 'dig-input');
    if (input === undefined) {
      console.warn('expected a Value input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    input.value = '123';
    input.fire('input');
    await sleep(450);
    const live = allByClass(rows, 'dig-row').find((node) => dump(node).includes('123'));
    if (live === undefined) {
      console.warn('expected a live row for 123, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    live.fire('click');
    if (allByClass(trail, 'crumb').length !== 2) {
      console.warn('expected a second crumb, got: ' + dump(trail));
      return false;
    }
    const [first] = allByClass(trail, 'crumb');
    first.fire('click');
    const [back] = allByClass(rows, 'dig-input');
    const text = dump(rows);
    if (back !== input || back.value !== '123' || text.includes('Double<123> = [123, 123]') === false) {
      console.warn('expected the typed input back, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Expansion rides the crumbs: developing the Pick side, drilling into it
 * and going back keeps the developed header, and going forward returns to
 * the drill, because the entry owns its expansion list.
 * @returns {Promise<boolean>} True when crumbs preserve the expansion.
 */
async function testDevelopedSideSurvivesCrumbs() {
  const {mod, done} = await bootEditor('develop-crumbs');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoTitleOrDone');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [toggle] = allByClass(rows, 'dig-toggle');
    if (toggle === undefined) {
      console.warn('expected a side toggle, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    toggle.fire('click', {
      stopPropagation() {},
    });
    const [pick] = allByClass(rows, 'dig-row').filter((node) => {
      return dump(node).includes('Pick<Todo, "title">');
    });
    if (pick === undefined) {
      console.warn('expected the Pick member row, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    pick.fire('click');
    if (allByClass(trail, 'crumb').length !== 2) {
      console.warn('expected two crumbs after the drill, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const [first, second] = allByClass(trail, 'crumb');
    first.fire('click');
    const [back] = allByClass(rows, 'dig-header');
    if (dump(back).includes('title: string') === false) {
      console.warn('expected the developed header back, got: ' + dump(back).slice(0, 500));
      return false;
    }
    second.fire('click');
    const [forward] = allByClass(rows, 'dig-header');
    if (dump(forward).includes('{completed: boolean}') === true) {
      console.warn('expected the drill view forward, got: ' + dump(forward).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A formula side box develops in place: clicking Pick in the
 * `Pick<Todo, "title"> & {completed: boolean}` header expands that member
 * while the sibling stays written, because drilling away destroys the view
 * the click came from. Inner parts keep drilling; only sides develop.
 * @returns {Promise<boolean>} True when the Pick box develops without pushing.
 */
async function testPickBoxDevelopsSideInPlace() {
  const {mod, done} = await bootEditor('pick-box-develops');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'TodoTitleOrDone');
    const rows = globalThis.document.getElementById('digrows');
    const trail = globalThis.document.getElementById('digtrail');
    const [header] = allByClass(rows, 'dig-header');
    const boxes = allByClass(header, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('Pick<Todo'))
      .sort((left, right) => dump(right).length - dump(left).length);
    if (boxes.length === 0) {
      console.warn('expected a clickable Pick box, got: ' + dump(header).slice(0, 500));
      return false;
    }
    boxes[0].fire('click', {
      stopPropagation() {},
    });
    if (allByClass(trail, 'crumb').length !== 1) {
      console.warn('expected no drill, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const [developed] = allByClass(rows, 'dig-header');
    const text = dump(developed);
    if (text.includes('title: string') === false || text.includes('{completed: boolean}') === false) {
      console.warn('expected the developed side with its sibling, got: ' + text.slice(0, 500));
      return false;
    }
    if (dump(rows).includes('type TodoTitleOrDone = Pick<Todo, "title"> & {completed: boolean};') === false) {
      console.warn('expected the full type to survive, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * The Type header parameter focuses its input: digging the Double
 * declaration shows Double<Value> with a clickable Value, because a bare
 * parameter has no constraint shape to dig but still has an input to type
 * into, and the header is where the user meets it first.
 * @returns {Promise<boolean>} True when clicking Value focuses the input.
 */
async function testTypeHeaderParameterFocusesInput() {
  const {mod, done} = await bootEditor('type-param-link');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'Double');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    if (header === undefined) {
      console.warn('expected a Type header, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    const values = allByClass(header, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node) === 'Value');
    if (values.length !== 1) {
      console.warn('expected one clickable header Value, got: ' + dump(header).slice(0, 500));
      return false;
    }
    const [input] = allByClass(rows, 'dig-input');
    if (input === undefined) {
      console.warn('expected a Value input, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    let focused = false;
    input.focus = () => {
      focused = true;
    };
    values[0].fire('click');
    if (focused === false) {
      console.warn('expected the Value click to focus its input');
      return false;
    }
    const text = dump(rows);
    if (text.includes('Double<Value>') === false || allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected the abstract view to survive the click, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * The look-through box opens its holder: clicking Double<string> inside
 * the DoubleString preview must land on Double with Value prefilled from
 * the clicked spelling, because staying on DoubleString regresses into the
 * same view forever with no way deeper.
 * @returns {Promise<boolean>} True when the box click specializes Double.
 */
async function testLookThroughBoxOpensHolder() {
  const {mod, done} = await bootEditor('lookthrough-box');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const doubled:', 'DoubleString');
    const rows = globalThis.document.getElementById('digrows');
    const boxes = allByClass(rows, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('Double<string>'))
      .sort((left, right) => dump(left).length - dump(right).length);
    if (boxes.length === 0) {
      console.warn('expected a clickable Double<string> box, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    boxes[0].fire('click', {
      stopPropagation() {},
    });
    const [input] = allByClass(rows, 'dig-input');
    const text = dump(rows);
    if (input === undefined || input.value !== 'string') {
      console.warn('expected a prefilled Value input, got: ' + text.slice(0, 800));
      return false;
    }
    if (text.includes('Double<string> = [string, string]') === false) {
      console.warn('expected the Double readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (text.includes('type Double<Value> = [Value, Value];') === false) {
      console.warn('expected the holder declaration, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A spread alias keeps its written inputs: digging DSDF<string, number>
 * shows the written declaration with both inputs prefilled and the live
 * readout, because the checker spreads the tuple to four element types
 * with no alias link while the reference still spells two arguments.
 * @returns {Promise<boolean>} True when the spread view keeps its inputs.
 */
async function testVariadicReferenceKeepsWrittenInputs() {
  const {mod, done} = await bootEditor('variadic-written');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const dsdf:', 'DSDF');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    const inputs = allByClass(rows, 'dig-input');
    if (inputs.length !== 2 || inputs[0].value !== 'string' || inputs[1].value !== 'number') {
      console.warn('expected First=string and Second=number inputs, got: ' + text.slice(0, 500));
      return false;
    }
    if (text.includes('type DSDF<First, Second>') === false || text.includes('Double<Second>') === false) {
      console.warn('expected the written declaration, got: ' + text.slice(0, 800));
      return false;
    }
    if (text.includes('DSDF<string, number> = [number, number,') === false) {
      console.warn('expected the live readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A mapped box keeps its written input: clicking Partial<Todo> inside the
 * PartialTodo preview prefills T with Todo, because the evaluated shape
 * reports no type arguments while the written syntax still spells them.
 * @returns {Promise<boolean>} True when the mapped box keeps its input.
 */
async function testPartialBoxKeepsWrittenInput() {
  const {mod, done} = await bootEditor('partial-box');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const partial:', 'PartialTodo');
    const rows = globalThis.document.getElementById('digrows');
    const boxes = allByClass(rows, 'dig-token')
      .filter((node) => typeof node.onclick === 'function' && dump(node).includes('Partial<Todo>'))
      .sort((left, right) => dump(left).length - dump(right).length);
    if (boxes.length === 0) {
      console.warn('expected a clickable Partial<Todo> box, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    boxes[0].fire('click', {
      stopPropagation() {},
    });
    const [input] = allByClass(rows, 'dig-input');
    const text = dump(rows);
    if (input === undefined || input.value !== 'Todo') {
      console.warn('expected a prefilled Todo input, got: ' + text.slice(0, 800));
      return false;
    }
    if (text.includes('Partial<Todo> = { title?:') === false) {
      console.warn('expected the Partial readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A mapped reference keeps its written input: Ctrl+clicking Partial inside
 * the PartialTodo declaration prefills T with Todo, because the reference
 * node still spells the argument the evaluated shape lost.
 * @returns {Promise<boolean>} True when the reference keeps its input.
 */
async function testPartialReferenceKeepsWrittenInput() {
  const {mod, done} = await bootEditor('partial-reference');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    const lines = src.split('\n');
    const line = lines.findIndex((text) => text.trimStart().startsWith('//') === false && text.includes('type PartialTodo ='));
    mod.editor.setValue(src);
    mod.editor.selection.moveTo(line, lines[line].indexOf('Partial<Todo>') + 1);
    mod.editor.execCommand('digType');
    const rows = globalThis.document.getElementById('digrows');
    const [input] = allByClass(rows, 'dig-input');
    const text = dump(rows);
    if (input === undefined || input.value !== 'Todo') {
      console.warn('expected a prefilled Todo input, got: ' + text.slice(0, 800));
      return false;
    }
    if (text.includes('Partial<Todo> = { title?:') === false) {
      console.warn('expected the Partial readout, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A keyof reference keeps its operator: digging TodoKeys shows the written
 * `keyof Todo` in Type with one row per resolved key, because resolving the
 * alias drops the alias link while the reference name still points at it.
 * @returns {Promise<boolean>} True when the operator and the keys share one screen.
 */
async function testKeyofReferenceKeepsOperatorAndKeys() {
  const {mod, done} = await bootEditor('keyof-operator');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digAnnotation(mod, src, 'const todoKeys:', 'TodoKeys');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    const [header] = allByClass(rows, 'dig-header');
    if (header === undefined || dump(header).includes('keyof Todo') === false) {
      console.warn('expected the written operator, got: ' + dump(header ?? rows).slice(0, 500));
      return false;
    }
    if (text.includes('type TodoKeys = keyof Todo;') === false) {
      console.warn('expected the own declaration, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-row').length !== 3 || text.includes('"title"') === false || text.includes('"description"') === false || text.includes('"completed"') === false) {
      console.warn('expected one row per key, got: ' + text.slice(0, 800));
      return false;
    }
    if (allByClass(rows, 'dig-input').length !== 0 || allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no inputs and no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A declaration name opens plain: digging PartialTodo where it is declared
 * shows the evaluated shape with its own declaration and no Inputs, because
 * the alias declares no parameters. The Partial<Todo> box in the preview is
 * the way to the T input.
 * @returns {Promise<boolean>} True when the declared alias opens plain.
 */
async function testPartialAliasNameShowsNoInputs() {
  const {mod, done} = await bootEditor('partial-alias-name');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    digDeclarationName(mod, src, 'PartialTodo');
    const rows = globalThis.document.getElementById('digrows');
    const text = dump(rows);
    const [header] = allByClass(rows, 'dig-header');
    if (header === undefined || dump(header).includes('title') === false) {
      console.warn('expected the evaluated Partial shape, got: ' + dump(header ?? rows).slice(0, 500));
      return false;
    }
    if (text.includes('type PartialTodo = Partial<Todo>;') === false) {
      console.warn('expected the own declaration, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-input').length !== 0) {
      console.warn('expected no inputs for the bare alias, got: ' + text.slice(0, 500));
      return false;
    }
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 500));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Clicking Flip in the JSDoc FlippedTodoDone preview opens Flip with both
 * written inputs, because the typedef spreads its parameters over two
 * template tags and both belong to it, and the specialization evaluates with
 * no error, because a JavaScript file probes through a JSDoc typedef rather
 * than a TypeScript only type alias.
 * @returns {Promise<boolean>} True when both inputs carry over and the readout is clean.
 */
async function testJsdocFlipBoxKeepsBothInputs() {
  const {mod, done} = await bootEditor('jsdoc-flip-box', 'code-00.js');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.js'), 'utf8');
    digAnnotation(mod, src, '@type {FlippedTodoDone}', 'FlippedTodoDone');
    const rows = globalThis.document.getElementById('digrows');
    const [preview] = allByClass(rows, 'dig-preview');
    const [flip] = allByClass(preview, 'dig-token').filter((node) => {
      return typeof node.onclick === 'function' && dump(node) === 'Flip<Todo, DoubleValue<"title">>';
    });
    if (flip === undefined) {
      console.warn('expected a clickable Flip box, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    flip.fire('click', {
      stopPropagation() {},
    });
    await sleep(450);
    const inputs = allByClass(rows, 'dig-input').map((input) => input.value);
    const expected = ['Todo', 'DoubleValue<"title">'];
    if (JSON.stringify(inputs) !== JSON.stringify(expected)) {
      console.warn('expected both written Flip inputs, got: ' + JSON.stringify(inputs));
      return false;
    }
    const text = dump(rows);
    if (allByClass(rows, 'dig-error').length > 0) {
      console.warn('expected no error, got: ' + text.slice(0, 800));
      return false;
    }
    if (text.includes('Flip<Todo, DoubleValue<"title">> = [DoubleValue<"title">, Todo]') === false) {
      console.warn('expected the specialized readout, got: ' + text.slice(0, 800));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * JSDoc generics the declaration journeys below wake: Flip spreads its
 * parameters over two template tags, Pair names both on one comma tag, and
 * Greet constrains its only parameter to string.
 */
const jsdocGenericsSource = `/**
 * @template A
 * @template B
 * @typedef {[B, A]} Flip
 */
/**
 * @template A, B
 * @typedef {{first: A, second: B}} Pair
 */
/**
 * @template {string} Name
 * @typedef {\`hello \${Name}\`} Greet
 */
const keep = 1;`;
/**
 * Wakes one JSDoc generic from its declaration in a JavaScript editor, types
 * the values into its inputs and reads the outcome, because the journeys
 * below differ only in the alias and the values.
 * @param {string} name - The typedef name to wake.
 * @param {Array<string>} values - One value per input, positionally.
 * @returns {Promise<{inputs: number, errors: number, results: number, text: string}>} The outcome.
 */
async function jsdocDeclarationOutcome(name, values) {
  const {mod, done} = await bootEditor('jsdoc-declaration-' + name + '-' + values.join('-'), 'code-00.js');
  try {
    digAnnotation(mod, jsdocGenericsSource, '} ' + name, name);
    const rows = globalThis.document.getElementById('digrows');
    const inputs = allByClass(rows, 'dig-input');
    await fillInputs(inputs, values);
    return {
      inputs: inputs.length,
      errors: allByClass(rows, 'dig-error').length,
      results: allByClass(rows, 'dig-result').length,
      text: dump(rows),
    };
  } finally {
    done();
  }
}
/**
 * Typing values into the split template Flip evaluates cleanly, even with
 * an object input whose braces sit inside the probe's own typedef braces,
 * because a JavaScript file probes through a JSDoc typedef the checker
 * accepts instead of a TypeScript only type alias.
 * @returns {Promise<boolean>} True when the Flip readout is clean.
 */
async function testJsdocFlipInputsSpecialize() {
  const outcome = await jsdocDeclarationOutcome('Flip', ['string', '{a: 1}']);
  const readout = 'Flip<string, {a: 1}> = [{ a: 1; }, string]';
  if (outcome.inputs !== 2 || outcome.errors > 0 || outcome.text.includes(readout) === false) {
    console.warn('expected a clean Flip readout, got: ' + outcome.text.slice(0, 800));
    return false;
  }
  return true;
}
/**
 * The comma spelling of one template tag opens the same two inputs as the
 * split spelling, because both declare every parameter of the typedef.
 * @returns {Promise<boolean>} True when the Pair readout is clean.
 */
async function testJsdocCommaTemplateInputsSpecialize() {
  const outcome = await jsdocDeclarationOutcome('Pair', ['1', '"b"']);
  const readout = 'Pair<1, "b"> = { first: 1; second: "b"; }';
  if (outcome.inputs !== 2 || outcome.errors > 0 || outcome.text.includes(readout) === false) {
    console.warn('expected a clean Pair readout, got: ' + outcome.text.slice(0, 800));
    return false;
  }
  return true;
}
/**
 * A constrained single template typedef specializes: Greet with "Bob" reads
 * out the template literal with no error, because only a checker verdict on
 * the input may surface, never a complaint about the probe's spelling.
 * @returns {Promise<boolean>} True when the greeted readout is clean.
 */
async function testJsdocGreetSpecializes() {
  const outcome = await jsdocDeclarationOutcome('Greet', ['"Bob"']);
  if (outcome.errors > 0 || outcome.text.includes('Greet<"Bob"> = "hello Bob"') === false) {
    console.warn('expected the greeted readout, got: ' + outcome.text.slice(0, 800));
    return false;
  }
  return true;
}
/**
 * A number input to Greet reports the string constraint and reads out
 * nothing, because the checker rejects it exactly as it would at a use site.
 * @returns {Promise<boolean>} True when one error and no readout render.
 */
async function testJsdocGreetReportsConstraint() {
  const outcome = await jsdocDeclarationOutcome('Greet', ['1']);
  if (outcome.errors !== 1 || outcome.results > 0) {
    console.warn('expected one constraint error, got: ' + outcome.text.slice(0, 800));
    return false;
  }
  return true;
}
/**
 * Fills a declaration's inputs and clicks one body box in its preview,
 * returning the view the click leads to, because the body box journeys
 * below differ only in language, source and values.
 * @param {string} codeFile - The boot file, deciding the language.
 * @param {string} src - The demo source.
 * @param {string} marker - Text on the declaration line, ahead of the name.
 * @param {string} name - The alias to wake.
 * @param {Array<string>} values - One value per input, positionally.
 * @param {string} boxText - The written text of the box to click.
 * @returns {Promise<{found: boolean, text: string, header: string}>} The resulting view.
 */
async function previewBoxOutcome(codeFile, src, marker, name, values, boxText) {
  const {mod, done} = await bootEditor('preview-box-' + codeFile + '-' + name, codeFile);
  try {
    digAnnotation(mod, src, marker, name);
    const rows = globalThis.document.getElementById('digrows');
    await fillInputs(allByClass(rows, 'dig-input'), values);
    const [preview] = allByClass(rows, 'dig-preview');
    const [box] = allByClass(preview, 'dig-token').filter((node) => {
      return typeof node.onclick === 'function' && dump(node) === boxText;
    });
    if (box === undefined) {
      return {found: false, text: dump(rows), header: ''};
    }
    box.fire('click', {
      stopPropagation() {},
    });
    const [header] = allByClass(rows, 'dig-header');
    return {found: true, text: dump(rows), header: header === undefined ? '' : dump(header)};
  } finally {
    done();
  }
}
/**
 * Clicking the `[B, A]` body of a filled Flip evaluates it with the typed
 * values, because the checker applies a scratch alias around the written
 * body, and the preview still names Flip, not the scratch alias.
 * @returns {Promise<boolean>} True when the swapped pair reads out under Flip.
 */
async function testFlipBodyBoxEvaluatesInputs() {
  const src = `type Flip<A, B> = [B, A];
  const keep = 1;`;
  const outcome = await previewBoxOutcome('code-errors.ts', src, 'type Flip<', 'Flip', ['string', '1'], '[B, A]');
  const named = outcome.text.includes('type Flip<A, B> = [B, A];');
  const leaked = outcome.text.includes('__Dig');
  if (outcome.found === false || outcome.header !== '[1, string]' || named === false || leaked) {
    console.warn('expected the evaluated Flip body, got: ' + outcome.text.slice(0, 500));
    return false;
  }
  return true;
}
/**
 * The JSDoc Flip body evaluates the same way, because the scratch alias is
 * spelled as a typedef with one template tag per parameter there.
 * @returns {Promise<boolean>} True when the swapped pair reads out under Flip.
 */
async function testJsdocFlipBodyBoxEvaluatesInputs() {
  const src = `/**
   * @template A
   * @template B
   * @typedef {[B, A]} Flip
   */
  const keep = 1;`;
  const outcome = await previewBoxOutcome('code-00.js', src, '} Flip', 'Flip', ['string', '1'], '[B, A]');
  const leaked = outcome.text.includes('__Dig');
  if (outcome.found === false || outcome.header !== '[1, string]' || leaked) {
    console.warn('expected the evaluated JSDoc Flip body, got: ' + outcome.text.slice(0, 500));
    return false;
  }
  return true;
}
/**
 * A value the checker rejects keeps the old drill: clicking the Greet body
 * with Name = 1 shows the unevaluated template, because the probe reported
 * the violated string constraint and a half-checked evaluation must never
 * pass for the answer.
 * @returns {Promise<boolean>} True when the template stays unevaluated.
 */
async function testRejectedValueKeepsBoxDrill() {
  const src = `type Greet<Name extends string> = \`hello \${Name}\`;
  const keep = 1;`;
  const body = `\`hello \${Name}\``;
  const outcome = await previewBoxOutcome('code-errors.ts', src, 'type Greet<', 'Greet', ['1'], body);
  const leaked = outcome.text.includes('__Dig');
  if (outcome.found === false || outcome.header !== body || leaked) {
    console.warn('expected the unevaluated template, got: ' + outcome.text.slice(0, 500));
    return false;
  }
  return true;
}
/**
 * Digging the JSDoc json variable shows the type its value infers to,
 * because tsc rejects the recursive Json typedef (TS2456) and types the
 * variable as its error any, which used to leave an any header and a
 * preview with nothing to click. The header now spells the value's object
 * type with clickable members, a note carries the checker's one reason,
 * and the preview is the Json typedef with its clickable parts, as the
 * TypeScript demo previews its accepted alias.
 * @returns {Promise<boolean>} True when the value type, note and typedef render.
 */
async function testJsdocRejectedAnnotationShowsValueType() {
  const {mod, done} = await bootEditor('jsdoc-rejected-annotation', 'code-00.js');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.js'), 'utf8');
    digAnnotation(mod, src, 'const json', 'json');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    const [preview] = allByClass(rows, 'dig-preview');
    const headerText = dump(header);
    const expected = '{\n  a: (string | number | { b: boolean; } | null)[];\n}';
    const clickable = (node) => typeof node.onclick === 'function';
    const headerLinks = allByClass(header, 'dig-token').filter(clickable);
    const previewLinks = allByClass(preview, 'dig-token').filter(clickable).map((node) => dump(node));
    const ok = (
      headerText === expected &&
      headerLinks.length > 0 &&
      allByClass(rows, 'dig-rejected').length === 1 &&
      allByClass(rows, 'dig-problem').length === 1 &&
      previewLinks.includes('Json[]')
    );
    if (!ok) {
      console.warn('expected the value type, one note and the Json typedef, got: ' + dump(rows).slice(0, 600));
    }
    return ok;
  } finally {
    done();
  }
}
/**
 * A deliberate any stays any: digging a variable annotated `@type {any}`
 * shows no value type and no note, because the user asked for any and the
 * checker's own any is not a rejected annotation.
 * @returns {Promise<boolean>} True when the header stays any without a note.
 */
async function testJsdocDeliberateAnyStaysAny() {
  const {mod, done} = await bootEditor('jsdoc-deliberate-any', 'code-00.js');
  try {
    const src = `/** @type {any} */
const loose = {a: 1};`;
    digAnnotation(mod, src, 'const loose', 'loose');
    const rows = globalThis.document.getElementById('digrows');
    const [header] = allByClass(rows, 'dig-header');
    const ok = dump(header) === 'any' && allByClass(rows, 'dig-rejected').length === 0;
    if (!ok) {
      console.warn('expected a plain any, got: ' + dump(rows).slice(0, 400));
    }
    return ok;
  } finally {
    done();
  }
}
/**
 * Going back to the json entry after a probe keeps the value's array
 * spelling: clicking the Json[] box in the preview runs a probe, which
 * rebuilds the program, and the crumb back used to render the stored type
 * through the newer checker, which no longer knows it and spelled
 * Array<string | number | { b: boolean; } | null> instead.
 * @returns {Promise<boolean>} True when the header reads the same after the round trip.
 */
async function testCrumbBackAfterProbeKeepsArraySpelling() {
  const {mod, done} = await bootEditor('crumb-back-after-probe', 'code-00.js');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.js'), 'utf8');
    digAnnotation(mod, src, 'const json', 'json');
    const rows = globalThis.document.getElementById('digrows');
    const [preview] = allByClass(rows, 'dig-preview');
    const box = allByClass(preview, 'dig-token').find((node) => {
      return typeof node.onclick === 'function' && dump(node) === 'Json[]';
    });
    if (box === undefined) {
      console.warn('expected a Json[] box in the preview, got: ' + dump(preview));
      return false;
    }
    box.fire('click', {stopPropagation() {}});
    await sleep(450);
    const crumbs = allByClass(globalThis.document.getElementById('digtrail'), 'crumb');
    crumbs[0].fire('click');
    const [header] = allByClass(rows, 'dig-header');
    const expected = '{\n  a: (string | number | { b: boolean; } | null)[];\n}';
    if (dump(header) !== expected) {
      console.warn('expected the array spelling after the crumb back, got: ' + dump(header));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * Digs the Wrap alias, types an input value and waits for the live probe.
 * @param {string} tag - The cache-busting tag.
 * @returns {Promise<{mod: object, done: Function, rows: object}>} The booted editor and its rows.
 */
async function digWrapWithLiveInput(tag) {
  const booted = await bootEditor(tag);
  const src = 'type Wrap<Item> = {items: Item[]};';
  digDeclarationName(booted.mod, src, 'Wrap');
  const rows = globalThis.document.getElementById('digrows');
  const [input] = allByClass(rows, 'dig-input');
  input.value = 'string | number';
  input.fire('input');
  await sleep(450);
  return {...booted, rows};
}
/**
 * A live readout row opens through the probe's checker: the row's type
 * exists only in the probe's program, so opening it through the editor's
 * newest checker spelled items: Array<string | number>.
 * @returns {Promise<boolean>} True when the opened row keeps the array spelling.
 */
async function testLiveRowOpensWithProbeChecker() {
  const {done, rows} = await digWrapWithLiveInput('live-row-probe-checker');
  try {
    const live = allByClass(rows, 'dig-row').find((row) => dump(row).includes('(number | string)[]'));
    if (live === undefined) {
      console.warn('expected the live items row, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    live.fire('click');
    const [header] = allByClass(rows, 'dig-header');
    if (dump(header) !== 'items: (string | number)[]') {
      console.warn('expected the live row header, got: ' + dump(header));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * A token of the live-evaluated header opens through the probe's checker:
 * the evaluated header spells the probe's types, and opening items through
 * the shown entry's checker spelled items: Array<string | number>.
 * @returns {Promise<boolean>} True when the opened member keeps the array spelling.
 */
async function testLiveHeaderTokenOpensWithProbeChecker() {
  const {done, rows} = await digWrapWithLiveInput('live-header-probe-checker');
  try {
    const [header] = allByClass(rows, 'dig-header');
    const items = allByClass(header, 'dig-token').find((node) => {
      return typeof node.onclick === 'function' && dump(node) === 'items';
    });
    if (items === undefined) {
      console.warn('expected a clickable items member, got: ' + dump(header));
      return false;
    }
    items.fire('click', {stopPropagation() {}});
    const [opened] = allByClass(rows, 'dig-header');
    if (dump(opened) !== 'items: (string | number)[]') {
      console.warn('expected the live member header, got: ' + dump(opened));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
/**
 * An abstract shape row still opens through the entry's own checker after
 * the live probe rebuilt the program, so items keeps its Item[] spelling
 * instead of Array<Item>.
 * @returns {Promise<boolean>} True when the opened row keeps the array spelling.
 */
async function testAbstractRowOpensWithEntryChecker() {
  const {done, rows} = await digWrapWithLiveInput('abstract-row-entry-checker');
  try {
    const abstract = allByClass(rows, 'dig-row').find((row) => dump(row).includes('Item[]'));
    if (abstract === undefined) {
      console.warn('expected the abstract items row, got: ' + dump(rows).slice(0, 500));
      return false;
    }
    abstract.fire('click');
    const [header] = allByClass(rows, 'dig-header');
    if (dump(header) !== 'items: Item[]') {
      console.warn('expected the abstract row header, got: ' + dump(header));
      return false;
    }
    return true;
  } finally {
    done();
  }
}
