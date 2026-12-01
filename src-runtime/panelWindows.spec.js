import {TypePanel, storedMapCheckWindowCap, storedMapCheckWindowMinTotalMs, storedMaxEventLogSize} from './TypePanel.js';
import {RTI_INFO   } from './version.js';
import {commitLabel} from './commitLabel.js';
import {options    } from './options.js';
import {breakpoints} from './inspectType.js';
import {recordCheck, recordMapRide, recordSkip, recordMapScan, recordSetScan, recordArrayScan, recordObjectScan, getCheckStats, resetCheckStats} from './checkStats.js';
import {reportedKeys} from './reportedKeys.js';
import {expandType  } from '../src-transpiler/expandType.js';
import {markFresh   } from './freshObjects.js';
import {collectFailPaths, explainMismatch} from './explainMismatch.js';
import {buildTypeTree} from './typeTree.js';
import {registerClass, classes} from './registerClass.js';
import {renderActualValue} from './Warning.js';
/**
 * Fake DOM substantial enough for TypePanel + compare windows: elements
 * carry props/styles/dataset, listeners are storable and firievable, and
 * remove()/isConnected track attachment.
 */
class FakeNode {
  constructor() {
    this.children = [];
    this.parent = null;
    this.listeners = {};
  }
  append(...nodes) {
    for (const node of nodes.flat(Infinity)) {
      if (node === undefined || node === null || node === false) {
        continue;
      }
      // Plain arrays push; HTMLCollection-shaped stand-ins only offer
      // indexed slots plus length, like the real live collection.
      if (Array.isArray(this.children)) {
        this.children.push(node);
      } else {
        this.children[this.children.length++] = node;
      }
      if (node instanceof FakeNode) {
        node.parent = this;
      }
    }
  }
  appendChild(node) {
    this.append(node);
    return node;
  }
  removeChild(node) {
    this.children = this.children.filter((_) => _ !== node);
    if (node instanceof FakeNode) {
      node.parent = null;
    }
    return node;
  }
  insertBefore(node, ref) {
    if (node === undefined || node === null || node === false) {
      return node;
    }
    const at = ref ? this.children.indexOf(ref) : -1;
    if (at === -1) {
      this.children.push(node);
    } else {
      this.children.splice(at, 0, node);
    }
    if (node instanceof FakeNode) {
      node.parent = this;
    }
    return node;
  }
  remove() {
    if (this.parent) {
      const kids = this.parent.children;
      if (Array.isArray(kids)) {
        this.parent.children = kids.filter((_) => _ !== this);
      } else {
        // HTMLCollection-shaped stand-in: compact in place, like the
        // live collection shrinking on a native remove.
        let dst = 0;
        for (let src = 0; src < kids.length; src++) {
          if (kids[src] !== this) {
            kids[dst++] = kids[src];
          }
        }
        for (let i = dst; i < kids.length; i++) {
          delete kids[i];
        }
        kids.length = dst;
      }
      this.parent = null;
    }
  }
  addEventListener(type, fn) {
    (this.listeners[type] ??= []).push(fn);
  }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] ?? []).filter((_) => _ !== fn);
  }
  fire(type, event = {}) {
    const full = {
      target: this,
      preventDefault: () => {},
      stopPropagation: () => {},
      ...event,
    };
    for (const fn of this.listeners[type] ?? []) {
      fn(full);
    }
  }
  contains(node) {
    if (node === this) {
      return true;
    }
    return this.children.some((_) => _ instanceof FakeNode && _.contains(node));
  }
  closest(selector) {
    const cls = selector.startsWith('.') ? selector.slice(1) : null;
    let node = this;
    while (node instanceof FakeNode) {
      const names = typeof node.className === 'string' ? node.className.split(' ') : [];
      if (cls && names.includes(cls)) {
        return node;
      }
      node = node.parent;
    }
    return null;
  }
  get isConnected() {
    let current = this;
    while (current.parent) {
      current = current.parent;
    }
    return current.connectedRoot === true;
  }
  getBoundingClientRect() {
    return {
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
    };
  }
}
class FakeElement extends FakeNode {
  constructor(tag) {
    super();
    this.tag = tag;
    this.dataset = {};
    this.style = {};
    this.attributes = {};
    this.classList = {
      added: new Set(),
      add: (...names) => names.forEach((_) => this.classList.added.add(_)),
      remove: (...names) => names.forEach((_) => this.classList.added.delete(_)),
      toggle: (name, force) => {
        const has = this.classList.added.has(name);
        const next = force === undefined ? !has : !!force;
        if (next) {
          this.classList.added.add(name);
        } else {
          this.classList.added.delete(name);
        }
        return next;
      },
      contains: (name) => this.classList.added.has(name),
    };
  }
  setAttribute(key, value) {
    this.attributes[key] = value;
  }
  // Like the browser's IDL attribute: an input's `value` is always a
  // string, so numeric assignments from constructors (and tests) must
  // come back as text, which is what onchange handlers assume when they
  // call `.trim()` or `Number(...)`. `null` maps to '' per the
  // LegacyNullToEmptyString annotation real inputs carry.
  set value(v) {
    this._value = v === null ? '' : String(v);
  }
  get value() {
    return this._value ?? '';
  }
  set innerHTML(_) {
    // Like the browser: replacing markup detaches all children.
    for (const child of this.children) {
      if (child instanceof FakeNode) {
        child.parent = null;
      }
    }
    this.children = [];
  }
  get innerHTML() {
    return '';
  }
  // Detached/unlaid-out elements measure zero, like a real browser.
  get offsetWidth() {
    return 0;
  }
  get offsetHeight() {
    return 0;
  }
}
class FakeText extends FakeNode {
  constructor(text) {
    super();
    this.text = text;
  }
}
/**
 * Installs fake browser globals, returning a restore function.
 * @returns {Function} Restore.
 */
function installFakeBrowser() {
  const saved = {};
  for (const key of ['document', 'window', 'localStorage', 'location', 'Node']) {
    saved[key] = globalThis[key];
  }
  const store = {};
  const body = new FakeElement('body');
  body.connectedRoot = true;
  const head = new FakeElement('head');
  const docListeners = {};
  const doc = {
    createElement: (tag) => new FakeElement(tag),
    createTextNode: (text) => new FakeText(String(text)),
    querySelectorAll: () => [],
    head,
    body,
    readyState: 'complete',
    defaultView: null,
    addEventListener: (type, fn) => {
      (docListeners[type] ??= []).push(fn);
    },
    removeEventListener: (type, fn) => {
      docListeners[type] = (docListeners[type] ?? []).filter((_) => _ !== fn);
    },
    fire: (type, event) => {
      for (const fn of docListeners[type] ?? []) {
        fn(event);
      }
    },
  };
  globalThis.Node = FakeNode;
  globalThis.document = doc;
  const winListeners = {};
  globalThis.window = {
    addEventListener: (type, fn) => {
      (winListeners[type] ??= []).push(fn);
    },
    removeEventListener: (type, fn) => {
      winListeners[type] = (winListeners[type] ?? []).filter((_) => _ !== fn);
    },
    fire: (type, event = {}) => {
      for (const fn of winListeners[type] ?? []) {
        fn(event);
      }
    },
    innerWidth: 1600,
    innerHeight: 900,
  };
  globalThis.localStorage = {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
    key: (i) => Object.keys(store)[i] ?? null,
    get length() {
      return Object.keys(store).length;
    },
  };
  globalThis.location = {
    hash: '',
    href: 'http://localhost/',
  };
  return () => {
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) {
        delete globalThis[key];
      } else {
        globalThis[key] = saved[key];
      }
    }
  };
}
function stubWarn(loc, name) {
  return {
    loc,
    name,
    expect: {
      type: 'object',
      properties: {
        a: 'number',
      },
    },
    value: {
      a: 1,
    },
    msg: `${loc} ${name} broke`,
    hits: 1,
    detailStrings: ['boom'],
  };
}
/**
 * Collects all text under a node: text nodes plus `textContent` props.
 * @param {*} node - Fake node, text node or string.
 * @returns {string} Concatenated text.
 */
function textOf(node) {
  if (node === undefined || node === null) {
    return '';
  }
  if (typeof node === 'string') {
    return node;
  }
  let out = node.text ?? '';
  if (typeof node.textContent === 'string') {
    out += node.textContent;
  }
  for (const child of node.children ?? []) {
    out += textOf(child);
  }
  return out;
}
/**
 * Finds the first node carrying a class name, depth first.
 * @param {*} node - The subtree to search.
 * @param {string} cls - The class name.
 * @returns {*} The node, or null.
 */
function findByClass(node, cls) {
  if (!node || typeof node === 'string') {
    return null;
  }
  const names = typeof node.className === 'string' ? node.className.split(' ') : [];
  if (names.includes(cls)) {
    return node;
  }
  for (const child of node.children ?? []) {
    const found = findByClass(child, cls);
    if (found) {
      return found;
    }
  }
  return null;
}
/**
 * Returns the Actual pane body of freshly built compare content.
 * @param {object} panel - The panel.
 * @param {object} warnObj - The warning row.
 * @returns {*} The Actual pane node.
 */
function actualPane(panel, warnObj) {
  const body = panel.buildCompareContent(warnObj);
  const grid = findByClass(body, 'rti-compare');
  const [, actual] = grid.children;
  const [, node] = actual.children;
  return node;
}
function withPanel(fn) {
  const restore = installFakeBrowser();
  try {
    TypePanel.instance = null;
    TypePanel.divAll = null;
    return fn(new TypePanel());
  } finally {
    restore();
  }
}
/**
 * Concatenated CSS text of every `<style>` node the panel injected.
 * @returns {string} Raw stylesheet text.
 */
function injectedCss() {
  return globalThis.document.head.children.map(textOf).join('\n');
}
/**
 * Extracts the declaration block for one selector from raw CSS.
 * @param {string} css - Raw stylesheet text.
 * @param {string} selector - The selector, including its opening brace.
 * @returns {string|null} Block without braces, or null.
 */
function cssBlock(css, selector) {
  const at = css.indexOf(selector);
  if (at === -1) {
    return null;
  }
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  if (open === -1 || close === -1) {
    return null;
  }
  return css.slice(open + 1, close);
}
/**
 * Grips must sit outside the window frame: inside grips overlay the body's
 * scrollbars, leaving only a few pixels grabbable. The window itself stays
 * `overflow: visible` so the outside grips are not clipped away, while the
 * scrollable body keeps its own `overflow: auto`.
 * @returns {boolean} True when every grip offset points outside.
 */
function testPanelResizersSitOutside() {
  return withPanel((panel) => {
    if (panel.div.style.overflow !== 'visible') {
      return false;
    }
    const css = injectedCss();
    const body = cssBlock(css, '.rti-body {');
    if (!body || !body.includes('overflow: auto')) {
      return false;
    }
    const want = {
      '.rti-handle-e {': 'right: -8px',
      '.rti-handle-w {': 'left: -8px',
      '.rti-handle-s {': 'bottom: -8px',
      '.rti-handle-n {': 'top: -5px',
      '.rti-handle-se {': ['right: -14px', 'bottom: -14px'],
      '.rti-handle-sw {': ['left: -14px', 'bottom: -14px'],
      '.rti-handle-ne {': ['right: -10px', 'top: -10px'],
      '.rti-handle-nw {': ['left: -10px', 'top: -10px'],
    };
    for (const [selector, props] of Object.entries(want)) {
      const block = cssBlock(css, selector);
      if (!block) {
        return false;
      }
      for (const prop of Array.isArray(props) ? props : [props]) {
        if (!block.includes(prop)) {
          return false;
        }
      }
    }
    return true;
  });
}
/**
 * Compare windows reuse the same outside grips, so their frame must not
 * clip them away; popped-out panels hide grips instead of sticking them
 * out past the viewport edges.
 * @returns {boolean} True when compare frames stay visible and popped hides.
 */
function testCompareWindowAllowsOutsideResizers() {
  return withPanel((panel) => {
    const css = injectedCss();
    const win = cssBlock(css, '.rti-compare-win {');
    if (!win || !win.includes('overflow: visible')) {
      return false;
    }
    const popped = cssBlock(css, '.rti-popped .rti-handle {');
    return !!popped && popped.includes('display: none');
  });
}
/**
 * Reads the caption button labels of a titlebar, left to right.
 * @param {*} titlebar - The titlebar node.
 * @returns {string[]} Button labels.
 */
function captionLabels(titlebar) {
  const caption = titlebar.children.find((_) => _.className === 'rti-caption');
  return caption.children.map((_) => _.textContent);
}
/**
 * The panel carries desktop window buttons (`_` minimize, `□` maximize,
 * pop-out kept last): maximizing fills the viewport and flips to `❐`,
 * restoring brings back the exact pre-maximize size. Maximized windows
 * ignore drags, resizes and caption-button double-clicks, titlebar
 * double-click restores, and maximized size is never persisted.
 * @returns {boolean} True when maximize/restore round-trips exactly.
 */
function testPanelMaximizeRestore() {
  return withPanel((panel) => {
    if (JSON.stringify(captionLabels(panel.titlebar)) !== JSON.stringify(['_', '□', '⧉'])) {
      return false;
    }
    if (panel.div.style.width !== '640px') {
      return false;
    }
    panel.buttonMaximize.onclick();
    if (panel.div.dataset.maximized !== 'true' || panel.buttonMaximize.textContent !== '❐') {
      return false;
    }
    if (!String(panel.div.style.width).includes('calc') || !panel.div.classList.contains('rti-maximized')) {
      return false;
    }
    const {divAll} = TypePanel;
    panel.titlebar.fire('mousedown', {
      clientX: 100,
      clientY: 100,
      target: panel.titlebar,
    });
    globalThis.document.fire('mousemove', {
      clientX: 500,
      clientY: 500,
    });
    globalThis.document.fire('mouseup', {});
    if (divAll.style.left !== '8px' || divAll.style.top !== '8px') {
      return false;
    }
    const grip = panel.div.children.find((_) => _?.dataset?.dir === 'e');
    grip.fire('mousedown', {
      clientX: 100,
      clientY: 100,
      target: grip,
    });
    globalThis.document.fire('mousemove', {
      clientX: 500,
      clientY: 100,
    });
    globalThis.document.fire('mouseup', {});
    if (!String(panel.div.style.width).includes('calc')) {
      return false;
    }
    panel.titlebar.fire('dblclick', {
      target: panel.buttonMaximize,
    });
    if (panel.div.dataset.maximized !== 'true') {
      return false;
    }
    panel.saveGeometry();
    if (globalThis.localStorage.getItem('rti-panel-geometry') !== null) {
      return false;
    }
    panel.titlebar.fire('dblclick', {
      target: panel.titlebar,
    });
    if (panel.div.dataset.maximized === 'true' || panel.buttonMaximize.textContent !== '□') {
      return false;
    }
    if (panel.div.style.width !== '640px' || panel.div.classList.contains('rti-maximized')) {
      return false;
    }
    panel.saveGeometry();
    const stored = globalThis.localStorage.getItem('rti-panel-geometry') || '';
    return stored.includes('640px') && !stored.includes('calc');
  });
}
/**
 * Compare windows carry desktop buttons (`_` minimize, `□` maximize, `×`
 * close): maximizing fills the viewport and flips to `❐`, restoring
 * brings back the exact pre-maximize size. Maximized windows ignore
 * drags, survive minimize/restore still maximized, and ignore the toggle
 * while minimized.
 * @returns {boolean} True when maximize/restore round-trips exactly.
 */
function testCompareMaximizeRestore() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const key = 'L1-a';
    const win = panel.compareWins.get(key);
    if (JSON.stringify(captionLabels(win.titlebar)) !== JSON.stringify(['_', '□', '×'])) {
      return false;
    }
    win.btnMax.onclick();
    if (win.el.dataset.maximized !== 'true' || win.btnMax.textContent !== '❐') {
      return false;
    }
    if (!String(win.el.style.width).includes('calc')) {
      return false;
    }
    win.titlebar.fire('mousedown', {
      clientX: 100,
      clientY: 100,
      target: win.titlebar,
    });
    globalThis.document.fire('mousemove', {
      clientX: 500,
      clientY: 500,
    });
    globalThis.document.fire('mouseup', {});
    if (win.el.style.left !== '8px' || win.el.style.top !== '8px') {
      return false;
    }
    panel.minimizeCompare(key);
    panel.restoreCompare(key);
    if (win.el.dataset.maximized !== 'true' || win.el.style.display !== '') {
      return false;
    }
    win.btnMax.onclick();
    if (win.el.dataset.maximized === 'true' || win.btnMax.textContent !== '□') {
      return false;
    }
    if (String(win.el.style.width).includes('calc')) {
      return false;
    }
    panel.minimizeCompare(key);
    win.btnMax.onclick();
    return win.minimized && win.el.style.display === 'none';
  });
}
/**
 * Collects every node carrying a class name, depth first.
 * @param {*} node - The subtree to search.
 * @param {string} cls - The class name.
 * @returns {Array} Matching nodes.
 */
function findAllByClass(node, cls) {
  const out = [];
  const walk = (current) => {
    if (!current || typeof current === 'string') {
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
 * Finds the branch disclosure behind a row key (`key : <details>`).
 * @param {*} node - The subtree to search.
 * @param {string} key - The row key.
 * @returns {*} The details node, or null.
 */
function rowDetails(node, key) {
  let found = null;
  const walk = (current) => {
    if (!current || typeof current === 'string' || found) {
      return;
    }
    const kids = current.children ?? [];
    if (kids.length === 3 && kids[0]?.textContent === key && kids[2]?.tag === 'details') {
      [, , found] = kids;
      return;
    }
    for (const child of kids) {
      walk(child);
    }
  };
  walk(node);
  return found;
}
/**
 * Renders an Actual-pane tree for a mismatched value, with diagnosis paths.
 * @param {*} value - The failing value.
 * @param {*} expect - The expected type.
 * @param {string} name - The argument name.
 * @returns {*} The rendered tree.
 */
function actualFor(value, expect, name) {
  const {findings} = explainMismatch(value, expect, name);
  return renderActualValue(value, name, collectFailPaths(findings));
}
/**
 * The reported `Map` case: exactly the failing entry highlights, the
 * passing entry does not, and the root starts open.
 * @returns {boolean} True when only the failing entry carries the hit.
 */
function testActualMapFailureHighlighted() {
  return withPanel(() => {
    const node = actualFor(
      new Map([['apiKey', null], ['other', 'x']]),
      expandType('Map<string, string | number>'),
      'config',
    );
    if (!node || node.children[0]?.open !== true) {
      return false;
    }
    const hits = findAllByClass(node, 'rti-fail-hit');
    return hits.length === 1 && textOf(hits[0]).includes('apiKey');
  });
}
/**
 * Nested failures expand themselves: the branch above the failure opens
 * while the clean sibling stays closed, and only the failing row hits.
 * @returns {boolean} True when expansion follows the failure.
 */
function testActualNestedFailureExpands() {
  return withPanel(() => {
    const node = actualFor(
      {
        a: {
          b: 1,
        },
        z: {
          y: 2,
        },
      },
      expandType('{a: {b: string}, z: {y: number}}'),
      'config',
    );
    if (!node) {
      return false;
    }
    const hits = findAllByClass(node, 'rti-fail-hit');
    if (hits.length !== 1 || !textOf(hits[0]).includes('b')) {
      return false;
    }
    return rowDetails(node, 'a')?.open === true && rowDetails(node, 'z')?.open !== true;
  });
}
/**
 * Failing `Set` members highlight by index, mirroring the differ paths.
 * @returns {boolean} True when only the failing member carries the hit.
 */
function testActualSetFailureHighlighted() {
  return withPanel(() => {
    const node = actualFor(new Set([1, 'x']), expandType('Set<number>'), 'tags');
    const hits = findAllByClass(node, 'rti-fail-hit');
    return hits.length === 1 && textOf(hits[0]).includes('"x"');
  });
}
/**
 * Failures past the first batch auto-load: the bad row is visible without
 * clicking and still highlighted.
 * @returns {boolean} True when the late failure reveals itself.
 */
function testActualFailuresRevealPastBatch() {
  return withPanel(() => {
    const properties = {};
    const value = {};
    for (let i = 0; i < 30; i++) {
      properties[`k${i}`] = 'number';
      value[`k${i}`] = i;
    }
    value.k29 = 'x';
    const node = actualFor(value, {
      type: 'object',
      properties,
    }, 'v');
    if (!node || !textOf(node).includes('k29')) {
      return false;
    }
    const hits = findAllByClass(node, 'rti-fail-hit');
    return hits.length === 1 && findByClass(node, 'rti-more') === null;
  });
}
/**
 * Recorded `Map` snapshots (worker crossings) highlight by entry path and
 * never leak the `$type` envelope as a row.
 * @returns {boolean} True when the recorded entry highlights.
 */
function testActualSnapshotMapHighlighted() {
  return withPanel(() => {
    const snapshot = {
      $type: 'Map',
      size: 1,
      entries: [['apiKey', null]],
    };
    const node = renderActualValue(snapshot, 'config', new Set(["config.get('apiKey')"]));
    if (!node || textOf(node).includes('$type')) {
      return false;
    }
    const hits = findAllByClass(node, 'rti-fail-hit');
    return hits.length === 1 && textOf(hits[0]).includes('apiKey');
  });
}
/**
 * Whole-value failures (no per-entry pinpoint) highlight the block itself.
 * @returns {boolean} True when the typed-array block carries the hit.
 */
function testActualWholeBlockFailure() {
  return withPanel(() => {
    const node = actualFor(new Uint8Array([1, 2]), 'string', 'v');
    if (!node || !textOf(node).includes('Uint8Array')) {
      return false;
    }
    return findAllByClass(node, 'rti-fail-hit').length === 1;
  });
}
/**
 * Audit of the remaining common types: every leaf renders a sane one-liner
 * without throwing and without false highlights.
 * @returns {boolean} True when every shape reads correctly.
 */
function testActualOtherTypesRender() {
  return withPanel(() => {
    const cases = [
      [new Date('2020-01-01T00:00:00.000Z'), 'Date'],
      [/ab+i/, '/ab+i/'],
      [new Error('boom'), 'boom'],
      [Promise.resolve(1), 'Promise'],
      [new WeakMap(), 'WeakMap'],
      [new WeakSet(), 'WeakSet'],
      [new URL('https://x.test/'), 'x.test'],
      [10n, '10n'],
      [Symbol('s'), 'Symbol'],
      [new ArrayBuffer(8), 'ArrayBuffer(8)'],
      [new DataView(new ArrayBuffer(4)), 'DataView(4)'],
    ];
    for (const [value, want] of cases) {
      const node = renderActualValue(value, 'v', new Set());
      const showsWant = node && textOf(node).includes(want);
      const hits = node ? findAllByClass(node, 'rti-fail-hit').length : -1;
      if (showsWant === false || hits !== 0) {
        return false;
      }
    }
    return true;
  });
}
/**
 * Branch headers name the shape: live arrays read `array [n]`, recorded
 * typed arrays keep their recorded tag instead of collapsing to `Object`.
 * @returns {boolean} True when headers name both shapes.
 */
function testActualBranchHeaders() {
  return withPanel(() => {
    const live = renderActualValue([1, 2], 'v', new Set());
    if (!live || !textOf(live).includes('array [2]')) {
      return false;
    }
    const snap = renderActualValue(
      {
        $type: 'Uint8Array',
        length: 2,
        values: [1, 2],
      },
      'v',
      new Set(),
    );
    return (
      !!snap &&
      textOf(snap).includes('Uint8Array(2)') &&
      !textOf(snap).includes('$type')
    );
  });
}
/**
 * Custom classes (game-engine `Vec3` and friends) render under their own
 * tag with one row per field, and differ-pinned fields highlight like any
 * other row.
 * @returns {boolean} True when the custom tag highlights its failure.
 */
function testActualCustomClassHighlighted() {
  class Boss {
    update() {}
  }
  registerClass(Boss);
  try {
    return withPanel(() => {
      const bad = markFresh(new Boss());
      bad.hp = 1;
      const node = actualFor(bad, 'Boss', 'boss');
      if (!node || !textOf(node).includes('Boss {1}') || textOf(node).includes('$type')) {
        return false;
      }
      const hits = findAllByClass(node, 'rti-fail-hit');
      return hits.length === 1 && textOf(hits[0]).includes('hp');
    });
  } finally {
    delete classes.Boss;
  }
}
/**
 * The type tree admits container shapes: a `Set` with a bad member renders
 * an amber ⚠ (not a red ✗) and starts open on the failure.
 * @returns {boolean} True when the root warns instead of failing.
 */
function testTypeTreeSetRootWarns() {
  return withPanel((panel) => {
    const tree = buildTypeTree(expandType('Set<string | number>'), new Set(['admin', true]), 'items', undefined, 'items');
    if (tree.passes !== 'shape') {
      return false;
    }
    const box = panel.renderTypeNode(tree, 0);
    const [details] = box.children;
    const [mark] = details?.children[0]?.children ?? [];
    return (
      mark?.textContent.includes('⚠') &&
      mark?.className.includes('rti-warn') &&
      findAllByClass(box, 'rti-warn').length === 1 &&
      details?.open === true
    );
  });
}
/**
 * End to end through the comparator: the Actual pane of a `Map` mismatch
 * carries exactly one highlighted entry row.
 * @returns {boolean} True when the wired pane highlights the failure.
 */
function testActualCompareHighlightsMap() {
  return withPanel((panel) => {
    const warnObj = {
      loc: 'L1',
      name: 'config',
      expect: expandType('Map<string, string>'),
      value: new Map([['apiKey', null]]),
      msg: 'm',
      hits: 1,
      detailStrings: [],
    };
    const node = actualPane(panel, warnObj);
    if (node.tag === 'pre') {
      return false;
    }
    const hits = findAllByClass(node, 'rti-fail-hit');
    return hits.length === 1 && textOf(hits[0]).includes('apiKey');
  });
}
function testOpenFocusDedupe() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    if (panel.compareWins.size !== 2) {
      return false;
    }
    panel.openComparator(stubWarn('L1', 'a'));
    return panel.compareWins.size === 2;
  });
}
function testMinimizeRestoreTaskbar() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const key = 'L1-a';
    // Open windows always hold a taskbar entry, minimized or not.
    if (panel.taskbarWins.children.length !== 1) {
      return false;
    }
    panel.minimizeCompare(key);
    const win = panel.compareWins.get(key);
    if (!win.minimized || win.el.style.display !== 'none') {
      return false;
    }
    if (panel.taskbar.style.display === 'none') {
      return false;
    }
    const [minEntry] = panel.taskbarWins.children;
    const isOnlyEntry = panel.taskbarWins.children.length === 1;
    if (isOnlyEntry === false || minEntry.className.includes('rti-taskbar-active')) {
      return false;
    }
    panel.restoreCompare(key);
    const [entry] = panel.taskbarWins.children;
    return (
      !win.minimized &&
      win.el.style.display === '' &&
      panel.taskbarWins.children.length === 1 &&
      entry.className.includes('rti-taskbar-active')
    );
  });
}
function testTaskbarActiveFollowsFront() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    const active = () => panel.taskbarWins.children
      .filter((_) => _.className.includes('rti-taskbar-active')).length;
    if (active() !== 1) {
      return false;
    }
    // Clicking the covered window flips the bright entry to it.
    globalThis.document.fire('mousedown', {
      target: panel.compareWins.get('L1-a').el.children[0],
    });
    const labels = panel.taskbarWins.children
      .filter((_) => _.className.includes('rti-taskbar-active'))
      .map((_) => _.textContent);
    return labels.length === 1 && labels[0].includes('L1-a');
  });
}
function testCloseDestroys() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.closeCompare('L1-a');
    return (
      panel.compareWins.size === 0 &&
      panel.compareFocus.length === 0 &&
      panel.taskbarWins.children.length === 0
    );
  });
}
function testEscClosesTopmost() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    globalThis.document.fire('keydown', {
      key: 'Escape',
    });
    if (panel.compareWins.size !== 1 || panel.compareWins.has('L2-b')) {
      return false;
    }
    globalThis.document.fire('keydown', {
      key: 'Escape',
    });
    return panel.compareWins.size === 0;
  });
}
function testClearClosesWindows() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.clear();
    return panel.compareWins.size === 0;
  });
}
function testSingletonNoStacking() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    if (panel.compareWins.size !== 1) {
      return false;
    }
    // Re-evaluation hands back the same panel, refreshed — never a twin.
    const again = new TypePanel();
    return (
      again === panel &&
      panel.compareWins.size === 0 &&
      panel.div.style.display !== 'none'
    );
  });
}
function testStaleInstanceIgnoresEvents() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const fresh = new TypePanel();
    if (fresh !== panel) {
      return false;
    }
    // A leaked pre-singleton instance must not process messages anymore.
    const stale = Object.create(TypePanel.prototype);
    stale.handleEvent({
      data: {
        type: 'rti',
        destination: 'ui',
        action: 'clear',
      },
    });
    if (panel.compareWins.size !== 0) {
      return false;
    }
    panel.openComparator(stubWarn('L2', 'b'));
    stale.handleEvent({
      data: {
        type: 'rti',
        destination: 'ui',
        action: 'clear',
      },
    });
    return panel.compareWins.size === 1;
  });
}
function testClickBringsToFront() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    const a = panel.compareWins.get('L1-a').el;
    const b = panel.compareWins.get('L2-b').el;
    if (!(Number(b.style.zIndex) > Number(a.style.zIndex))) {
      return false;
    }
    // Document-capture path with a nested target (e.g. titlebar content),
    // as a real browser dispatches it.
    globalThis.document.fire('mousedown', {
      target: a.children[0],
    });
    return Number(a.style.zIndex) > Number(b.style.zIndex);
  });
}
function testTaskbarEntryFrontsOrRestores() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    const entries = () => panel.taskbarWins.children;
    if (entries().length !== 2) {
      return false;
    }
    // Inactive entry fronts without minimizing; active entry minimizes;
    // minimized entry reopens. Toggle on active state.
    entries()[0].onclick();
    const a = panel.compareWins.get('L1-a');
    if (a.minimized || panel.activeWindow !== 'L1-a') {
      return false;
    }
    panel.taskbarWins.children[0].onclick();
    if (!a.minimized) {
      return false;
    }
    panel.taskbarWins.children[0].onclick();
    return !a.minimized && panel.activeWindow === 'L1-a';
  });
}
function testRtiEntryFocusesPanelWithCount() {
  return withPanel((panel) => {
    if (panel.taskbarRti.textContent !== 'RTI') {
      return false;
    }
    // Fresh panel starts front/active: the first click minimizes
    // immediately instead of no-op fronting an already-front panel.
    if (panel.activeWindow !== 'panel') {
      return false;
    }
    panel.taskbarRti.onclick();
    if (panel.div.style.display !== 'none') {
      return false;
    }
    panel.taskbarRti.onclick();
    if (panel.div.style.display === 'none' || panel.activeWindow !== 'panel') {
      return false;
    }
    const {
      count: prev,
    } = options;
    options.count = 1;
    try {
      panel.updateErrorCount();
    } finally {
      options.count = prev;
    }
    return panel.taskbarRti.textContent === 'RTI (1 error)';
  });
}
function testOutsideClickClearsAll() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    // Click on bare page (not a window): everything goes dim, nothing bright.
    globalThis.document.fire('mousedown', {
      target: globalThis.document.body,
    });
    if (panel.activeWindow !== null) {
      return false;
    }
    const titles = (key) => panel.compareWins.get(key).titlebar.classList;
    const bright = panel.taskbarWins.children
      .filter((_) => _.className.includes('rti-taskbar-active'));
    return (
      titles('L1-a').contains('rti-inactive') === true &&
      panel.titlebar.classList.contains('rti-inactive') === true &&
      bright.length === 0
    );
  });
}
function testPanelClickFrontsOverCompares() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const winZ = Number(panel.compareWins.get('L1-a').el.style.zIndex);
    const {divAll} = TypePanel;
    if (!(winZ > Number(divAll.style.zIndex))) {
      return false;
    }
    // Click inside the main panel wrapper: it must front above compares,
    // main title blue again, taskbar kept above everything.
    globalThis.document.fire('mousedown', {
      target: panel.toolbar,
    });
    const panelZ = Number(divAll.style.zIndex);
    const titles = (key) => panel.compareWins.get(key).titlebar.classList;
    return (
      panelZ > winZ &&
      Number(panel.taskbar.style.zIndex) > panelZ &&
      panel.titlebar.classList.contains('rti-inactive') === false &&
      titles('L1-a').contains('rti-inactive') === true
    );
  });
}
function testActiveTitleFollowsClick() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    const titles = (key) => panel.compareWins.get(key).titlebar.classList;
    if (titles('L1-a').contains('rti-inactive') !== true) {
      return false;
    }
    if (titles('L2-b').contains('rti-inactive') !== false) {
      return false;
    }
    globalThis.document.fire('mousedown', {
      target: panel.compareWins.get('L1-a').el.children[0],
    });
    return titles('L1-a').contains('rti-inactive') === false &&
      titles('L2-b').contains('rti-inactive') === true;
  });
}
function testGrabActivatesWindow() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    panel.setActive(null);
    // Grabbing the titlebar (drag start) marks the window active.
    panel.compareWins.get('L1-a').titlebar.fire('mousedown', {
      clientX: 10,
      clientY: 10,
    });
    return panel.activeWindow === 'L1-a';
  });
}
function testPointerdownFronts() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    const a = panel.compareWins.get('L1-a').el;
    const b = panel.compareWins.get('L2-b').el;
    globalThis.document.fire('pointerdown', {
      target: a.children[0],
    });
    return Number(a.style.zIndex) > Number(b.style.zIndex) && panel.activeWindow === 'L1-a';
  });
}
function testTaskbarAlwaysVisible() {
  return withPanel((panel) => {
    if (panel.taskbar.style.display === 'none') {
      return false;
    }
    panel.hide();
    if (panel.taskbar.style.display === 'none') {
      return false;
    }
    panel.show();
    return panel.taskbar.style.display !== 'none';
  });
}
function testCompareWindowsResizable() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const {el} = panel.compareWins.get('L1-a');
    const dirs = el.children
      .map((_) => _?.dataset?.dir)
      .filter(Boolean)
      .sort();
    return JSON.stringify(dirs) === JSON.stringify(['e', 'n', 'ne', 'nw', 's', 'se', 'sw', 'w']);
  });
}
/**
 * Replays the real browser sequence for a taskbar click: document-capture
 * mousedown first, then the entry's own click. The press must neither
 * destroy the pressed button (a rebuild detaches it, so no click would
 * ever dispatch) nor clobber the active state the toggle reads.
 * @returns {boolean} True when the press survives and the click focuses.
 */
function testTaskbarPressKeepsButtonAlive() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    panel.openComparator(stubWarn('L2', 'b'));
    const [entry] = panel.taskbarWins.children;
    const before = panel.activeWindow;
    if (before === 'panel' || before === 'L1-a') {
      return false;
    }
    globalThis.document.fire('mousedown', {
      target: entry,
    });
    if (!entry.isConnected || panel.activeWindow !== before) {
      return false;
    }
    entry.onclick();
    return panel.activeWindow === 'L1-a' && !panel.compareWins.get('L1-a').minimized;
  });
}
/**
 * Drags a compare window far past every edge: the caption stays on-screen
 * and grabbable, so no window is ever lost.
 * @returns {boolean} True when both corners clamp into the viewport.
 */
function testDragCannotLoseWindow() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const {el, titlebar} = panel.compareWins.get('L1-a');
    const press = {
      clientX: 100,
      clientY: 100,
      target: titlebar,
    };
    globalThis.document.fire('mousedown', press);
    titlebar.fire('mousedown', press);
    globalThis.document.fire('mousemove', {
      clientX: 5000,
      clientY: 5000,
    });
    globalThis.document.fire('mouseup', {});
    // Fake viewport is 1600x900: sliver stays at right/bottom caption.
    if (el.style.left !== '1536px' || el.style.top !== '872px') {
      return false;
    }
    globalThis.document.fire('mousedown', press);
    titlebar.fire('mousedown', press);
    globalThis.document.fire('mousemove', {
      clientX: -5000,
      clientY: -5000,
    });
    globalThis.document.fire('mouseup', {});
    return el.style.left === '64px' && el.style.top === '0px';
  });
}
/**
 * Grows a compare window past the top/left edges: the caption edge
 * clamps instead of leaving the screen.
 * @returns {boolean} True when both grips clamp into the viewport.
 */
function testResizeKeepsCaptionOnScreen() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const {el} = panel.compareWins.get('L1-a');
    const grip = (dir) => el.children.find((_) => _?.dataset?.dir === dir);
    const north = grip('n');
    const pressN = {
      clientX: 100,
      clientY: 100,
      target: north,
    };
    globalThis.document.fire('mousedown', pressN);
    north.fire('mousedown', pressN);
    globalThis.document.fire('mousemove', {
      clientX: 100,
      clientY: -5000,
    });
    globalThis.document.fire('mouseup', {});
    if (el.style.top !== '0px') {
      return false;
    }
    const west = grip('w');
    const pressW = {
      clientX: 100,
      clientY: 100,
      target: west,
    };
    globalThis.document.fire('mousedown', pressW);
    west.fire('mousedown', pressW);
    globalThis.document.fire('mousemove', {
      clientX: -5000,
      clientY: 100,
    });
    globalThis.document.fire('mouseup', {});
    return el.style.left === '64px';
  });
}
/**
 * Poisoned persisted geometry (or a shrunk screen) revives on-screen
 * instead of stranding the panel where no grab can reach it.
 * @returns {boolean} True when stale geometry clamps into the viewport.
 */
function testStaleGeometryClampedToViewport() {
  return withPanel((panel) => {
    globalThis.localStorage.setItem(
      'rti-panel-geometry',
      JSON.stringify({
        left: '-2000px',
        top: '3000px',
      }),
    );
    panel.applyGeometry();
    return TypePanel.divAll.style.left === '64px' && TypePanel.divAll.style.top === '872px';
  });
}
/**
 * Shrinks the viewport (docked devtools) past live window positions: the
 * real `resize` event pulls the panel and every compare window back
 * on-screen instead of stranding them where no grab can reach.
 * @returns {boolean} True when the resize revives every window, wired once.
 */
function testViewportShrinkRevivesWindows() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const win = panel.compareWins.get('L1-a');
    TypePanel.divAll.style.left = '1500px';
    TypePanel.divAll.style.top = '850px';
    win.el.style.left = '1400px';
    win.el.style.top = '800px';
    if (!TypePanel.viewportClampedViews.has(globalThis.window)) {
      return false;
    }
    globalThis.window.innerWidth = 800;
    globalThis.window.innerHeight = 600;
    globalThis.window.fire('resize', {});
    const panelLeftOk = TypePanel.divAll.style.left === '736px';
    const panelTopOk = TypePanel.divAll.style.top === '572px';
    const winLeftOk = win.el.style.left === '736px';
    const winTopOk = win.el.style.top === '572px';
    return (
      panelLeftOk &&
      panelTopOk &&
      winLeftOk &&
      winTopOk
    );
  });
}
/**
 * Fresh panels dock at the validated start position from `localStorage`,
 * defaulting to bottom-right on junk.
 * @returns {boolean} True when every corner (and the default) anchors right.
 */
function testPanelStartPositions() {
  return withPanel(() => {
    const prev = options.panelPosition;
    try {
      const cases = [
        ['bottom-right', 'bottom-right'],
        ['bottom-left', 'bottom-left'],
        ['top-right', 'top-right'],
        ['top-left', 'top-left'],
        ['junk', 'bottom-right'],
      ];
      const want = {
        'bottom-right': ['auto', '0px', 'auto', '0px'],
        'bottom-left': ['auto', '0px', '0px', 'auto'],
        'top-right': ['0px', 'auto', 'auto', '0px'],
        'top-left': ['0px', 'auto', '0px', 'auto'],
      };
      for (const [stored, expected] of cases) {
        globalThis.localStorage.setItem('rti-panel-position', stored);
        TypePanel.instance = null;
        TypePanel.divAll = null;
        const fresh = new TypePanel();
        const {style} = TypePanel.divAll;
        const [top, bottom, left, right] = want[expected];
        const anchored = style.top === top && style.bottom === bottom;
        const sided = style.left === left && style.right === right;
        const synced = options.panelPosition === expected && fresh.selectPosition.value === expected;
        if (!anchored || !sided || !synced) {
          return false;
        }
      }
      return true;
    } finally {
      options.panelPosition = prev;
    }
  });
}
/**
 * `center` docks a fresh panel mid-viewport (fallbacks cover measuring
 * before layout; the post-append re-dock uses the live size).
 * @returns {boolean} True when center computes from the 1600x900 viewport.
 */
function testPanelStartCenter() {
  return withPanel(() => {
    const prev = options.panelPosition;
    try {
      globalThis.localStorage.setItem('rti-panel-position', 'center');
      TypePanel.instance = null;
      TypePanel.divAll = null;
      const fresh = new TypePanel();
      const {style} = TypePanel.divAll;
      const centered = style.left === '480px' && style.top === '290px';
      const unanchored = style.right === 'auto' && style.bottom === 'auto';
      const synced = options.panelPosition === 'center' && fresh.selectPosition.value === 'center';
      return (
        centered &&
        unanchored &&
        synced
      );
    } finally {
      options.panelPosition = prev;
    }
  });
}
/**
 * The settings-menu select re-docks live, persists, and normalizes junk.
 * @returns {boolean} True when menu moves, storage and options follow.
 */
function testPanelPositionMenu() {
  return withPanel((panel) => {
    const prev = options.panelPosition;
    try {
      if (panel.selectPosition.children.length !== 5) {
        return false;
      }
      panel.selectPosition.value = 'top-right';
      panel.selectPosition.onchange();
      const {style} = TypePanel.divAll;
      const anchored = style.top === '0px' && style.bottom === 'auto';
      const sided = style.left === 'auto' && style.right === '0px';
      const stored = globalThis.localStorage.getItem('rti-panel-position') === 'top-right';
      if (!anchored || !sided || !stored || options.panelPosition !== 'top-right') {
        return false;
      }
      panel.selectPosition.value = 'junk';
      panel.selectPosition.onchange();
      const fallback = TypePanel.divAll.style.bottom === '0px';
      const corner = TypePanel.divAll.style.right === '0px';
      return (
        fallback &&
        corner &&
        options.panelPosition === 'bottom-right'
      );
    } finally {
      options.panelPosition = prev;
    }
  });
}
/**
 * A persisted drag wins over the start position (which still normalizes).
 * @returns {boolean} True when geometry survives a conflicting start.
 */
function testPersistedPositionWinsOverStart() {
  return withPanel(() => {
    const prev = options.panelPosition;
    try {
      globalThis.localStorage.setItem('rti-panel-position', 'top-left');
      globalThis.localStorage.setItem(
        'rti-panel-geometry',
        JSON.stringify({
          left: '100px',
          top: '100px',
        }),
      );
      TypePanel.instance = null;
      TypePanel.divAll = null;
      const fresh = new TypePanel();
      const {style} = TypePanel.divAll;
      const kept = style.left === '100px' && style.top === '100px';
      const synced = options.panelPosition === 'top-left' && fresh.selectPosition.value === 'top-left';
      return kept && synced;
    } finally {
      options.panelPosition = prev;
    }
  });
}
/**
 * Re-instantiating the panel (REPL re-runs) must keep fetching: the
 * singleton hand-back plus a real window `message` still lands a row.
 * @returns {boolean} True when the error arrives after re-instantiation.
 */
function testSecondInstantiationStillFetchesErrors() {
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const again = new TypePanel();
      if (again !== panel) {
        return false;
      }
      const sink = {
        postMessage: () => {},
      };
      const msg = {
        source: null,
        srcElement: sink,
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L1',
          name: 'a',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L1-a',
        },
      };
      globalThis.window.fire('message', msg);
      const warnObj = panel.warnings['L1-a'];
      return !!warnObj && panel.warnedTable.contains(warnObj.tr);
    } finally {
      options.mode = prevMode;
    }
  });
}
/**
 * A detached panel wrapper (closed pop-out, wiped body) is revived, not
 * rebuilt: re-instantiating hands back the same panel and re-appends its
 * wrapper, so rows and listeners survive the wipe instead of stacking a
 * twin that orphans the old state.
 * @returns {boolean} True when the same panel revives and fetches.
 */
function testCorpsePanelRebuildsLive() {
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      TypePanel.divAll.remove();
      const revived = new TypePanel();
      const alive = revived === panel && TypePanel.divAll.isConnected && TypePanel.instance === panel;
      if (!alive) {
        return false;
      }
      // Rebuilding re-syncs options from storage; re-quiet for the fetch.
      options.mode = 'never';
      const sink = {
        postMessage: () => {},
      };
      const msg = {
        source: null,
        srcElement: sink,
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L1',
          name: 'a',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L1-a',
        },
      };
      globalThis.window.fire('message', msg);
      const warnObj = revived.warnings['L1-a'];
      return !!warnObj && revived.warnedTable.contains(warnObj.tr);
    } finally {
      options.mode = prevMode;
    }
  });
}
/**
 * Entry chunks evaluate before `DOMContentLoaded` (two bundles on one
 * page): the second `new TypePanel()` must hand back the still-unscheduled
 * first panel instead of building a twin, and the single scheduled attach
 * must land exactly one panel div in the wrapper.
 * @returns {boolean} True when one panel survives two pre-load constructions.
 */
function testPreLoadTwinEntryHandsBackSinglePanel() {
  const restore = installFakeBrowser();
  try {
    TypePanel.instance = null;
    TypePanel.divAll = null;
    globalThis.document.readyState = 'loading';
    const first = new TypePanel();
    const second = new TypePanel();
    if (second !== first || TypePanel.instance !== first) {
      return false;
    }
    globalThis.document.readyState = 'complete';
    globalThis.document.fire('DOMContentLoaded');
    // One wrapper holding exactly the panel div plus its stats window:
    // a twin construction would have appended a second panel div.
    const kids = TypePanel.divAll.children;
    return (
      TypePanel.divAll.isConnected &&
      kids.filter((kid) => kid === first.div).length === 1 &&
      kids.length === 2
    );
  } finally {
    restore();
  }
}
/**
 * Own-runtime rows keep the bare `loc-name` key and the bare loc text:
 * a single registry on the page renders exactly like before the source
 * stamp existed.
 * @returns {boolean} True when local traffic is untagged and unkeyed plainly.
 */
function testLocalSourceKeepsBareKeyAndLoc() {
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const sink = {
        postMessage: () => {},
      };
      const msg = {
        source: null,
        srcElement: sink,
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L1',
          name: 'a',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L1-a',
          source: options.runtimeId,
        },
      };
      globalThis.window.fire('message', msg);
      const warnObj = panel.warnings['L1-a'];
      return (
        !!warnObj &&
        warnObj.td_location.textContent === 'L1' &&
        panel.eventLog[panel.eventLog.length - 1].key === 'L1-a'
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
/**
 * Foreign-runtime rows (worker, iframe, version mix) land under an
 * `@source`-suffixed key with the source id on the Loc cell, so two
 * registries never merge one row or blend their failures silently.
 * @returns {boolean} True when foreign traffic is keyed and tagged.
 */
function testForeignSourceKeysAndTagsRow() {
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const sink = {
        postMessage: () => {},
      };
      const msg = {
        source: null,
        srcElement: sink,
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L1',
          name: 'a',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L1-a',
          source: 'foreign-registry',
        },
      };
      globalThis.window.fire('message', msg);
      const warnObj = panel.warnings['L1-a@foreign-registry'];
      const rowIsForeignTagged = (
        !!warnObj &&
        !panel.warnings['L1-a'] &&
        warnObj.td_location.textContent === 'L1 @foreign-registry'
      );
      if (!rowIsForeignTagged) {
        return false;
      }
      // The Debug button must arm the bare key the checker looks up, not
      // the `@source`-suffixed panel key: otherwise foreign rows toggle
      // the icon yet never break, and local rows would break only by
      // accident of sharing the same string. Foreign registries get the
      // arm over the bus; the same-evaluation row arms the checking-side
      // set straight away (posting back onto `window` would only echo
      // into the panel's own inbox, which refuses UI breakpoint traffic),
      // so the next same-runtime trip hits `debugger` either way.
      const armed = [];
      warnObj.event = {
        source: {
          postMessage: (sent) => armed.push(sent),
        },
      };
      warnObj.button_dbgInput.onclick();
      const foreignArmedOverBus = (
        warnObj.dbg === true &&
        armed.length === 1 &&
        armed[0].action === 'addBreakpoint' &&
        armed[0].key === 'L1-a'
      );
      if (!foreignArmedOverBus) {
        return false;
      }
      warnObj.event = {
        source: null,
        srcElement: null,
      };
      warnObj.button_dbgInput.onclick();
      warnObj.button_dbgInput.onclick();
      return warnObj.dbg === true && breakpoints.has('L1-a');
    } finally {
      options.mode = prevMode;
    }
  });
}
/**
 * Hide/show round-trips through the flex column, never the blank default:
 * the panel div carries no class, so `display = ''` falls back to `block`,
 * which silently disables the flex cap the scrollable body depends on —
 * the body then grows to full content height and paints over the page with
 * no scrollbar. A second entry-chunk construction (same page, two bundles)
 * takes the same path through `show()`, so it must preserve flex too.
 * @returns {boolean} True when flex survives hide/show and re-construction.
 */
function testShowRestoresFlexColumn() {
  return withPanel((panel) => {
    if (panel.div.style.display !== 'flex') {
      return false;
    }
    panel.hide();
    if (panel.div.style.display !== 'none') {
      return false;
    }
    panel.show();
    if (panel.div.style.display !== 'flex') {
      return false;
    }
    const again = new TypePanel();
    return again === panel && panel.div.style.display === 'flex';
  });
}
/**
 * `clear()` (Clear button or re-instantiation) resets the whole session:
 * rows, event log, and the validation counter — so the badge matches the
 * table instead of bragging about dead runs.
 * @returns {boolean} True when count and badge zero out with the rows.
 */
function testClearResetsErrorCount() {
  return withPanel((panel) => {
    const prev = options.count;
    try {
      options.count = 5;
      panel.updateErrorCount();
      const again = new TypePanel();
      const zeroed = options.count === 0 && panel.spanErrors.innerText === 'Type validation errors: 0';
      const badge = panel.taskbarRti.textContent === 'RTI' && panel.titleText.textContent.startsWith('Runtime Type Inspector v');
      return (
        again === panel &&
        zeroed &&
        badge
      );
    } finally {
      options.count = prev;
    }
  });
}
function testCompareActualShowsTree() {
  // The Actual pane reuses the error table's value renderer: an expandable
  // tree, not a flat snapshot dump.
  return withPanel((panel) => {
    const node = actualPane(panel, stubWarn('L1', 'a'));
    if (!node.className.includes('rti-line') || node.tag === 'pre') {
      return false;
    }
    const text = textOf(node);
    if (!text.includes('a') || !text.includes('1')) {
      return false;
    }
    const snap = actualPane(
      panel,
      {
        ...stubWarn('L1', 'b'),
        value: {
          $type: 'FakeWindow',
          name: '',
          location: {
            $type: 'FakeLocation',
          },
        },
      },
    );
    const snapText = textOf(snap);
    return (
      snap.className.includes('rti-line') &&
      snapText.includes('FakeWindow') &&
      snapText.includes('FakeLocation') &&
      !snapText.includes('$type')
    );
  });
}
function testCompareActualBatches() {
  // Wide passing values batch: marker first, more on click. Failing rows
  // always auto-load instead (see the reveal test below), so the fixture
  // must pass its check — every excess key is a finding otherwise.
  return withPanel((panel) => {
    const big = {};
    for (let i = 0; i < 25; i++) {
      big[`k${i}`] = i;
    }
    const node = actualPane(panel, {
      ...stubWarn('L1', 'c'),
      value: big,
      expect: 'any',
    });
    const marker = findByClass(node, 'rti-more');
    if (!marker || !textOf(node).includes('...(+5 more)') || textOf(node).includes('k24')) {
      return false;
    }
    marker.onclick();
    const text = textOf(node);
    return (
      text.includes('k24') &&
      !text.includes('...(+') &&
      findByClass(node, 'rti-more') === null
    );
  });
}
function testRepeatBumpsHitsWithoutLogChurn() {
  // A checking-side repeat tick carries only the key: the row's hit count
  // advances but the event log keeps just the first full occurrence.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L2',
          name: 'b',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L2-b',
        },
      });
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          key: 'L2-b',
          repeat: true,
        },
      });
      const warnObj = panel.warnings['L2-b'];
      return (
        !!warnObj &&
        warnObj.hits === 2 &&
        panel.eventLog.length === 1
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
function testCoalescedDeltaBumpsHitsAndCount() {
  // A coalesced flush carries the tick count as `ticks`: the row bumps by
  // the delta while the event log still keeps just the first full
  // occurrence. Totals need no panel touch: the checking side already
  // counted every failure before the tick was noted.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L2d',
          name: 'b',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L2d-b',
        },
      });
      const before = options.count;
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          key: 'L2d-b',
          repeat: true,
          ticks: 41,
        },
      });
      const warnObj = panel.warnings['L2d-b'];
      return (
        !!warnObj &&
        warnObj.hits === 42 &&
        options.count === before &&
        panel.eventLog.length === 1
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
function testRepeatUnknownKeyDropped() {
  // A repeat for a key the panel never saw (reloaded after the report) has
  // no row to bump and no payload to build one from: it lands nowhere.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          key: 'nope-x',
          repeat: true,
        },
      });
      return !panel.warnings['nope-x'] && panel.eventLog.length === 0;
    } finally {
      options.mode = prevMode;
    }
  });
}
function testClearResetsReportedKeys() {
  // Clear starts a fresh session checking-side too: the next failure after
  // it must report in full, not as a key-only repeat for a wiped row.
  return withPanel((panel) => {
    try {
      reportedKeys.set('L3-c', 'string');
      panel.clear();
      return !reportedKeys.has('L3-c');
    } finally {
      reportedKeys.clear();
    }
  });
}
/**
 * Runs code with `console.warn` recording calls instead of printing.
 * @param {Function} fn - The code to run.
 * @returns {any[]} The recorded call argument lists.
 */
function recordWarns(fn) {
  const calls = [];
  const orig = console.warn;
  console.warn = (...args) => {
    calls.push(args);
  };
  try {
    fn();
    return calls;
  } finally {
    console.warn = orig;
  }
}
function testUnknownActionWarnsInsteadOfThrowing() {
  // A miswired sender (e.g. worker-destined settings forwarded to the
  // panel) must diagnose, not crash the dispatch with `this[action]`.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const sink = {
        postMessage: () => {},
      };
      const warns = recordWarns(() => {
        globalThis.window.fire(
          'message',
          {
            source: null,
            srcElement: sink,
            data: {
              type: 'rti',
              destination: 'ui',
              action: 'bogus',
              key: 'x',
            },
          },
        );
      });
      return warns.length === 1 && Object.keys(panel.warnings).length === 0;
    } finally {
      options.mode = prevMode;
    }
  });
}
function testDuplicateDeliveryWarnsOnce() {
  // One object twice is two listeners on one target (e.g. a redundant
  // `parent` forward when `parent === window`), never two failures:
  // warn once, process unchanged (no silent drops). Both deliveries still
  // bump the row, but the log folds the samish second report into the
  // first entry instead of logging the same error twice.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const sink = {
        postMessage: () => {},
      };
      const event = {
        source: null,
        srcElement: sink,
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L9',
          name: 'dup',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L9-dup',
        },
      };
      const warns = recordWarns(() => {
        globalThis.window.fire('message', event);
        globalThis.window.fire('message', event);
      });
      const warnObj = panel.warnings['L9-dup'];
      return (
        warns.length === 1 &&
        !!warnObj &&
        warnObj.hits === 2 &&
        panel.eventLog.length === 1 &&
        panel.eventLog[0].hits === 2
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
/**
 * Builds one full addError envelope for a loc/name pair, mirroring what
 * the checking side posts on a first-seen (or mode-changed) failure.
 * @param {string} loc - String like `WebGLState#setMaterial`.
 * @param {string} name - Name of the argument.
 * @param {*} value - The offending value.
 * @param {string} valueToString - The value preview.
 * @param {string[]} strings - The validator messages.
 * @returns {object} The message event payload wrapper.
 */
function fullAddError(loc, name, value, valueToString, strings) {
  return {
    data: {
      type: 'rti',
      destination: 'ui',
      action: 'addError',
      value,
      expect: 'number',
      loc,
      name,
      valueToString,
      strings,
      extras: [],
      key: `${loc}-${name}`,
      stack: ['Error', 'at setMaterial (app.js:1:1)'],
    },
  };
}
function testSamishFullReportsFoldIntoOneLogEntry() {
  // One check failing with alternating values (false, undefined, false for
  // one argument) used to log every mode flip as its own entry; now the
  // samish reports fold into the stored entry like the row already does:
  // one entry, the latest failure visible, hits following the row.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const key = 'L7-samish';
      panel.addError(fullAddError('L7', 'samish', false, 'false', ['false fails']));
      panel.addError(fullAddError('L7', 'samish', undefined, 'undef', ['undefined fails']));
      panel.addError(fullAddError('L7', 'samish', false, 'false', ['false fails']));
      const warnObj = panel.warnings[key];
      return (
        !!warnObj &&
        warnObj.hits === 3 &&
        panel.eventLog.length === 1 &&
        panel.eventLog[0].key === key &&
        panel.eventLog[0].hits === 3 &&
        panel.eventLog[0].valueToString === 'false' &&
        panel.eventLog[0].messages.join() === 'false fails'
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
function testRepeatDeltaSyncsFoldedLogHits() {
  // A coalesced repeat tick bumps the row without logging; the folded log
  // entry still follows so the single entry reports the true fire count.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const key = 'L7-repeat';
      panel.addError(fullAddError('L7', 'repeat', false, 'false', ['false fails']));
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          key,
          repeat: true,
          ticks: 41,
        },
      });
      const warnObj = panel.warnings[key];
      return (
        !!warnObj &&
        warnObj.hits === 42 &&
        panel.eventLog.length === 1 &&
        panel.eventLog[0].hits === 42
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
function testDistinctKeysLogSeparately() {
  // Folding is per key: two different checks still log two entries, and a
  // re-report of the first folds into its own slot without touching order.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.addError(fullAddError('L8', 'first', 1, '1', ['one fails']));
      panel.addError(fullAddError('L8', 'second', 2, '2', ['two fails']));
      panel.addError(fullAddError('L8', 'first', 3, '3', ['three fails']));
      return (
        panel.eventLog.length === 2 &&
        panel.eventLog[0].key === 'L8-first' &&
        panel.eventLog[0].valueToString === '3' &&
        panel.eventLog[0].hits === 2 &&
        panel.eventLog[1].key === 'L8-second'
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
function testValuesModeKeepsOneEntryPerValue() {
  // `values` folding keeps alternating failures side by side instead of
  // collapsing them: false, undefined, false lands two slots, and cycling
  // back to false reuses its own slot with content refreshed and hits
  // accumulated — the row still counts every firing.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.setLogMode('values');
      const key = 'L7-values';
      panel.addError(fullAddError('L7', 'values', false, 'false', ['false fails']));
      panel.addError(fullAddError('L7', 'values', undefined, 'undef', ['undefined fails']));
      panel.addError(fullAddError('L7', 'values', false, 'false', ['false fails']));
      const warnObj = panel.warnings[key];
      return (
        !!warnObj &&
        warnObj.hits === 3 &&
        panel.eventLog.length === 2 &&
        panel.eventLog[0].key === key &&
        panel.eventLog[0].valueToString === 'false' &&
        panel.eventLog[0].hits === 2 &&
        panel.eventLog[1].key === key &&
        panel.eventLog[1].valueToString === 'undef' &&
        panel.eventLog[1].hits === 1
      );
    } finally {
      options.mode = prevMode;
      panel.setLogMode('one');
    }
  });
}
function testFullModeLogsEveryReport() {
  // `full` skips folding entirely: every report lands its own entry with
  // its own single firing, mirroring the pre-fold log for full history.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.setLogMode('full');
      const key = 'L7-full';
      panel.addError(fullAddError('L7', 'full', false, 'false', ['false fails']));
      panel.addError(fullAddError('L7', 'full', undefined, 'undef', ['undefined fails']));
      const warnObj = panel.warnings[key];
      return (
        !!warnObj &&
        warnObj.hits === 2 &&
        panel.eventLog.length === 2 &&
        panel.eventLog[0].valueToString === 'false' &&
        panel.eventLog[0].hits === 1 &&
        panel.eventLog[1].valueToString === 'undef' &&
        panel.eventLog[1].hits === 1
      );
    } finally {
      options.mode = prevMode;
      panel.setLogMode('one');
    }
  });
}
function testLogModeButtonsFlipFolding() {
  // The toolbar button stays exactly like main (`Download log`): only the
  // settings-menu select switches the folding, and the log header names it
  // for the reader.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      if (findButtonByLabel(panel.toolbar, 'full') || findButtonByLabel(panel.toolbar, 'values')) {
        return false;
      }
      const download = findButtonByLabel(panel.toolbar, 'Download log');
      const fresh = !!download && panel.logMode === 'one' && download === panel.buttonDownloadLog;
      if (!fresh) {
        return false;
      }
      const opts = panel.selectLogMode.children.map((_) => _.text ?? _.textContent).join();
      if (opts !== 'one,values,full') {
        return false;
      }
      panel.selectLogMode.value = 'values';
      panel.selectLogMode.onchange();
      const values = panel.logMode === 'values' &&
        panel.buttonDownloadLog.textContent === 'Download log';
      if (!values) {
        return false;
      }
      const hinted = panel.getLogMeta().llmHint.includes('Log mode is `values`');
      panel.setLogMode('bogus');
      const kept = panel.logMode === 'values' && panel.selectLogMode.value === 'values';
      return values && hinted && kept;
    } finally {
      options.mode = prevMode;
    }
  });
}
function testModeSwitchRefoldsAccumulatedLog() {
  // The 4.2 MB pattern: `full` accumulates every report unfolded, then
  // switching back to `one` collapses what is already logged, so the next
  // download carries one entry per key instead of the whole history.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.setLogMode('full');
      const key = 'L7-reswitch';
      panel.addError(fullAddError('L7', 'reswitch', false, 'false', ['false fails']));
      panel.addError(fullAddError('L7', 'reswitch', undefined, 'undef', ['undefined fails']));
      panel.addError(fullAddError('L7', 'reswitch', false, 'false', ['false fails']));
      if (panel.eventLog.length !== 3) {
        return false;
      }
      panel.setLogMode('one');
      return (
        panel.eventLog.length === 1 &&
        panel.eventLog[0].key === key &&
        panel.eventLog[0].valueToString === 'false' &&
        panel.eventLog[0].hits === 3
      );
    } finally {
      options.mode = prevMode;
      panel.setLogMode('one');
    }
  });
}
function testFullOverflowToOneKeepsEveryKey() {
  // The empty-download pattern: `full` past the cap used to evict quiet
  // keys off the front while hot keys hogged the log, so switching back to
  // `one` downloaded two entries for 114 rows. Now every key's latest
  // entry survives the cap, and the refold stamps the exact row counts.
  return withPanel((panel) => {
    const prevMode = options.mode;
    const prevCap = panel.maxEventLogSize;
    options.mode = 'never';
    try {
      panel.maxEventLogSize = 3;
      panel.setLogMode('full');
      panel.addError(fullAddError('L7', 'quiet', 1, '1', ['one fails']));
      panel.addError(fullAddError('L7', 'hot', false, 'false', ['false fails']));
      panel.addError(fullAddError('L7', 'hot', undefined, 'undef', ['undefined fails']));
      panel.addError(fullAddError('L7', 'hot', false, 'false', ['false fails']));
      panel.addError(fullAddError('L7', 'hot', undefined, 'undef', ['undefined fails']));
      const quietKey = 'L7-quiet';
      const hotKey = 'L7-hot';
      if (panel.eventLog.length !== 3 || findEntry(panel, quietKey) === undefined) {
        return false;
      }
      panel.setLogMode('one');
      if (panel.eventLog.length !== 2) {
        return false;
      }
      const quiet = findEntry(panel, quietKey);
      const hot = findEntry(panel, hotKey);
      const warnQuiet = panel.warnings[quietKey];
      const warnHot = panel.warnings[hotKey];
      return (
        quiet !== undefined &&
        quiet.hits === warnQuiet.hits &&
        warnQuiet.hits === 1 &&
        hot !== undefined &&
        hot.hits === warnHot.hits &&
        warnHot.hits === 4
      );
    } finally {
      panel.maxEventLogSize = prevCap;
      options.mode = prevMode;
      panel.setLogMode('one');
    }
  });
  function findEntry(target, key) {
    return target.eventLog.find((entry) => entry.key === key);
  }
}
function testFullCapDropsOldestDistinctKeys() {
  // The ceiling holds even with no duplicates to fold: three distinct keys
  // at cap 2 keep the two newest, so the download never exceeds the knob.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const prevCap = panel.maxEventLogSize;
      panel.maxEventLogSize = 2;
      panel.setLogMode('full');
      panel.addError(fullAddError('L7', 'first', 1, '1', ['one fails']));
      panel.addError(fullAddError('L7', 'second', 2, '2', ['two fails']));
      panel.addError(fullAddError('L7', 'third', 3, '3', ['three fails']));
      const kept = (
        panel.eventLog.length === 2 &&
        panel.eventLog[0].key === 'L7-second' &&
        panel.eventLog[1].key === 'L7-third'
      );
      if (!kept) {
        return false;
      }
      const meta = panel.getLogMeta().counts;
      return (
        meta.events === 2 &&
        meta.loggedReports === 3 &&
        meta.distinctWarnings === 3
      );
    } finally {
      options.mode = prevMode;
      panel.maxEventLogSize = storedMaxEventLogSize();
      panel.setLogMode('one');
    }
  });
}
function testDatalessMessageIgnored() {
  // Foreign traffic sometimes posts without any payload: ignore it
  // silently (warning per foreign message would spam), don't crash.
  return withPanel((panel) => {
    const warns = recordWarns(() => {
      globalThis.window.fire('message', {});
    });
    return warns.length === 0 && Object.keys(panel.warnings).length === 0;
  });
}
function testTransmittedStackPreferred() {
  // The checking-side stack (real call site) lands in the log verbatim;
  // the panel must not overwrite it with its own message-handling frames.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      const stack = ['Error', 'at ValFn (app.js:10:5)', 'at tick (app.js:20:3)'];
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L4',
          name: 's',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L4-s',
          stack,
        },
      });
      return (
        panel.eventLog.length === 1 &&
        panel.eventLog[0].stack !== undefined &&
        JSON.stringify(panel.eventLog[0].stack) === JSON.stringify(stack)
      );
    } finally {
      options.mode = prevMode;
    }
  });
}
function testMissingStackFallsBack() {
  // Senders without a stack (indexed-access/division warnings, older
  // runtimes) still get a locally captured one instead of an empty slot.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'L5',
          name: 't',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'L5-t',
        },
      });
      const logged = panel.eventLog.length === 1 ? panel.eventLog[0].stack : undefined;
      return Array.isArray(logged) && logged.length >= 1;
    } finally {
      options.mode = prevMode;
    }
  });
}
/**
 * Closing the popped-out window via `×` leaves the wrapper connected to a
 * dead document (`isConnected` stays true), so reopening must dock it back
 * into the page instead of rendering into the closed window forever.
 * @returns {boolean} True when a dead popup docks home on reconstruction.
 */
function testDeadPopoutReattachesOnReopen() {
  return withPanel((panel) => {
    panel.popoutWin = {
      closed: true,
      close() {},
    };
    panel.buttonPopout.textContent = '🗗';
    const deadBody = new FakeElement('body');
    deadBody.connectedRoot = true;
    globalThis.document.body.removeChild(TypePanel.divAll);
    deadBody.append(TypePanel.divAll);
    const revived = new TypePanel();
    return (
      revived === panel &&
      TypePanel.divAll.parent === globalThis.document.body &&
      panel.popoutWin === null &&
      panel.buttonPopout.textContent === '⧉'
    );
  });
}
/**
 * A wrapper living in any document but this one (popup surviving an SPA
 * navigation, adopted nodes) docks home even with no pop-out state left.
 * @returns {boolean} True when a foreign-document wrapper docks home.
 */
function testForeignDocumentReattachesOnReopen() {
  return withPanel((panel) => {
    const deadBody = new FakeElement('body');
    deadBody.connectedRoot = true;
    globalThis.document.body.removeChild(TypePanel.divAll);
    deadBody.append(TypePanel.divAll);
    TypePanel.divAll.ownerDocument = {
      name: 'popup-document',
    };
    const revived = new TypePanel();
    delete TypePanel.divAll.ownerDocument;
    return revived === panel && TypePanel.divAll.parent === globalThis.document.body;
  });
}
/**
 * Same stranding without reconstruction: showing the panel (e.g. via the
 * taskbar RTI entry) recovers first, so the button never shows dead air.
 * @returns {boolean} True when show() docks a stranded panel home.
 */
function testShowRecoversStrandedPanel() {
  return withPanel((panel) => {
    panel.popoutWin = {
      closed: true,
      close() {},
    };
    const deadBody = new FakeElement('body');
    deadBody.connectedRoot = true;
    globalThis.document.body.removeChild(TypePanel.divAll);
    deadBody.append(TypePanel.divAll);
    panel.show();
    return TypePanel.divAll.parent === globalThis.document.body && panel.popoutWin === null;
  });
}
/**
 * Builds a second-document stub with its own listener registry, standing
 * in for the popped-out window's document.
 * @returns {object} The stub document.
 */
function popupDocument() {
  const listeners = {};
  return {
    defaultView: {
      innerWidth: 1600,
      innerHeight: 900,
    },
    addEventListener: (type, fn) => {
      (listeners[type] ??= []).push(fn);
    },
    removeEventListener: (type, fn) => {
      listeners[type] = (listeners[type] ?? []).filter((_) => _ !== fn);
    },
    fire: (type, event = {}) => {
      for (const fn of listeners[type] ?? []) {
        fn(event);
      }
    },
  };
}
/**
 * Dragging a popped-out compare window: its moves dispatch to the popup
 * document, never the opener's, so the drag must listen there.
 * @returns {boolean} True when popup-document moves drag the window.
 */
function testPopoutDragUsesOwnDocument() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const {el, titlebar} = panel.compareWins.get('L1-a');
    const popupDoc = popupDocument();
    el.ownerDocument = popupDoc;
    const press = {
      clientX: 100,
      clientY: 100,
      target: titlebar,
    };
    titlebar.fire('mousedown', press);
    const home = [el.style.left, el.style.top];
    globalThis.document.fire('mousemove', {
      clientX: 500,
      clientY: 500,
    });
    if (el.style.left !== home[0] || el.style.top !== home[1]) {
      return false;
    }
    popupDoc.fire('mousemove', {
      clientX: 200,
      clientY: 150,
    });
    popupDoc.fire('mouseup', {});
    return el.style.left === '100px' && el.style.top === '50px';
  });
}
/**
 * Resizing a popped-out compare window listens on the popup document too.
 * @returns {boolean} True when popup-document moves resize the window.
 */
function testPopoutResizeUsesOwnDocument() {
  return withPanel((panel) => {
    panel.openComparator(stubWarn('L1', 'a'));
    const {el} = panel.compareWins.get('L1-a');
    const popupDoc = popupDocument();
    el.ownerDocument = popupDoc;
    const grip = el.children.find((_) => _?.dataset?.dir === 'e');
    grip.fire('mousedown', {
      clientX: 100,
      clientY: 100,
      target: grip,
    });
    globalThis.document.fire('mousemove', {
      clientX: 500,
      clientY: 100,
    });
    if (el.style.width !== undefined) {
      return false;
    }
    popupDoc.fire('mousemove', {
      clientX: 500,
      clientY: 100,
    });
    popupDoc.fire('mouseup', {});
    return el.style.width === '400px';
  });
}
/**
 * Each warning row carries its own copy button: clicking copies that row's
 * message and marks it green until the message refreshes. The full-log copy
 * is gone (Download log covers that); per-row is what gets pasted around.
 * @returns {boolean} True when row copy marks green with the message text.
 */
function testRowCopyButtonCopies() {
  return withPanel((panel) => {
    globalThis.document.execCommand = () => true;
    try {
      const prevMode = options.mode;
      options.mode = 'never';
      try {
        panel.addError({
          data: {
            type: 'rti',
            destination: 'ui',
            action: 'addError',
            value: 1,
            expect: 'string',
            loc: 'L9',
            name: 'z',
            valueToString: '1',
            strings: ['boom'],
            extras: [],
            key: 'L9-z',
          },
        });
      } finally {
        options.mode = prevMode;
      }
      const warnObj = panel.warnings['L9-z'];
      if (!warnObj?.button_copy || warnObj.button_copy.textContent !== '📋') {
        return false;
      }
      if (warnObj.messageText !== 'http://localhost/\nL9> \'z\': boom\nvalue: 1') {
        return false;
      }
      warnObj.button_copy.onclick();
      return warnObj.button_copy.textContent === '📋' &&
        warnObj.button_copy.classList.contains('rti-copied');
    } finally {
      delete globalThis.document.execCommand;
    }
  });
}
/**
 * Fresh content means not copied yet: a re-reported row loses its green
 * mark instead of claiming an old copy still stands for new text.
 * @returns {boolean} True when a full re-report clears the copy mark.
 */
function testRowCopyMarkResetsOnRefresh() {
  return withPanel((panel) => {
    globalThis.document.execCommand = () => true;
    try {
      const prevMode = options.mode;
      options.mode = 'never';
      try {
        panel.addError({
          data: {
            type: 'rti',
            destination: 'ui',
            action: 'addError',
            value: 1,
            expect: 'string',
            loc: 'L9',
            name: 'z',
            valueToString: '1',
            strings: ['boom'],
            extras: [],
            key: 'L9-z',
          },
        });
      } finally {
        options.mode = prevMode;
      }
      const warnObj = panel.warnings['L9-z'];
      warnObj.button_copy.onclick();
      if (!warnObj.button_copy.classList.contains('rti-copied')) {
        return false;
      }
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 'other',
          expect: 'string',
          loc: 'L9',
          name: 'z',
          valueToString: 'other',
          strings: ['bang'],
          extras: [],
          key: 'L9-z',
        },
      });
      return warnObj.button_copy.textContent === '📋' &&
        !warnObj.button_copy.classList.contains('rti-copied');
    } finally {
      delete globalThis.document.execCommand;
    }
  });
}
/**
 * The whole-log Copy button is gone: per-row copy plus Download log cover
 * both needs with one fewer toolbar entry.
 * @returns {boolean} True when no Copy-log button remains.
 */
function testCopyLogButtonGone() {
  return withPanel((panel) => panel.buttonCopyLog === undefined &&
    !textOf(panel.toolbar).includes('Copy log'));
}
/**
 * Builds a popup-window stub with its own document, standing in for a real
 * `window.open` result.
 * @param {object} body - The popup document body.
 * @returns {{popup: object, opened: object[]}} Stub plus captured open calls.
 */
function popupStub(body) {
  const opened = [];
  const docListeners = {};
  const popupDoc = {
    title: '',
    head: {
      appendChild() {},
    },
    body,
    defaultView: null,
    addEventListener: (type, fn) => {
      (docListeners[type] ??= []).push(fn);
    },
  };
  const popup = {
    closed: false,
    close() {},
    document: popupDoc,
    addEventListener() {},
  };
  return {
    popup,
    opened,
    open: (...args) => {
      opened.push(args);
      return popup;
    },
  };
}
/**
 * Popping out opens a fresh unnamed window: a reused name would recapture a
 * stale pre-reload popup and steal the fresh panel into it, leaving the page
 * empty while believing it is popped out.
 * @returns {boolean} True when the popup opens `_blank` and hosts the panel.
 */
function testPopoutOpensBlankWindow() {
  return withPanel((panel) => {
    const body = new FakeElement('body');
    const stub = popupStub(body);
    globalThis.window.open = stub.open;
    panel.popout();
    return (
      stub.opened[0]?.[1] === '_blank' &&
      TypePanel.divAll.parent === body &&
      panel.buttonPopout.textContent === '🗗'
    );
  });
}
/**
 * Popped-out sizes are popup-managed (`100%`/`100vh`): persisting them would
 * clobber the good docked geometry, so reloads would start wrong-sized.
 * @returns {boolean} True when a live pop-out saves nothing.
 */
function testSaveGeometrySkipsPopout() {
  return withPanel((panel) => {
    panel.popoutWin = {
      closed: false,
      close() {},
    };
    panel.saveGeometry();
    return globalThis.localStorage.getItem('rti-panel-geometry') === null;
  });
}
/**
 * Back-forward-cache resurrection re-runs no script: a `pageshow` with
 * `persisted` docks a panel whose pop-out died meanwhile, so the revived
 * page never believes it is popped out while showing nothing.
 * @returns {boolean} True when a persisted pageshow docks home.
 */
function testPageshowRecoversStrandedPanel() {
  return withPanel((panel) => {
    panel.popoutWin = {
      closed: true,
      close() {},
    };
    const deadBody = new FakeElement('body');
    deadBody.connectedRoot = true;
    globalThis.document.body.removeChild(TypePanel.divAll);
    deadBody.append(TypePanel.divAll);
    globalThis.window.fire('pageshow', {
      persisted: false,
    });
    if (TypePanel.divAll.parent !== deadBody) {
      return false;
    }
    globalThis.window.fire('pageshow', {
      persisted: true,
    });
    return TypePanel.divAll.parent === globalThis.document.body && panel.popoutWin === null;
  });
}
/**
 * Feeds one addError message through the panel's window bus, with the
 * given sink as the message source, so later `send*StateToWorker` calls
 * target the captured `postMessage`s.
 * @param {*} panel - The panel.
 * @param {{messages: any[], postMessage: Function}} sink - Message capture.
 * @returns {void}
 */
function feedError(panel, sink) {
  const msg = {
    source: sink,
    data: {
      type: 'rti',
      destination: 'ui',
      action: 'addError',
      value: 1,
      expect: 'string',
      loc: 'L1',
      name: 'a',
      valueToString: '1',
      strings: ['boom'],
      extras: [],
      key: 'L1-a',
    },
  };
  globalThis.window.fire('message', msg);
}
function testWindowedCheckboxWiresOptionStorageAndWorker() {
  return withPanel((panel) => {
    const prevWindowed = options.windowedChecks;
    const sink = {
      messages: [],
      postMessage(data) {
        this.messages.push(data);
      },
    };
    try {
      options.windowedChecks = false;
      const prevMode = options.mode;
      options.mode = 'never';
      feedError(panel, sink);
      options.mode = prevMode;
      panel.inputWindowed.checked = true;
      panel.inputWindowed.onchange();
      return (
        options.windowedChecks === true &&
        localStorage.getItem('rti-windowed-checks') === 'true' &&
        sink.messages.some(_ => _.action === 'windowedChecks' && _.value === true && _.destination === 'worker')
      );
    } finally {
      options.windowedChecks = prevWindowed;
    }
  });
}
function testWindowCapInputClampsAndForwards() {
  // A user cap round trips into option, stamped storage and worker, and
  // garbage input never clobbers the live value.
  return withPanel((panel) => {
    const prevCap = options.mapCheckWindowCap;
    const sink = {
      messages: [],
      postMessage(data) {
        this.messages.push(data);
      },
    };
    try {
      const prevMode = options.mode;
      options.mode = 'never';
      feedError(panel, sink);
      options.mode = prevMode;
      panel.inputWindowCap.value = '256';
      panel.inputWindowCap.onchange();
      const applied = options.mapCheckWindowCap === 256 &&
        localStorage.getItem('rti-window-cap') === `256|${prevCap}` &&
        sink.messages.some(_ => _.action === 'mapCheckWindowCap' && _.value === 256 && _.destination === 'worker');
      // Garbage input (half typed) must not clobber the live cap.
      panel.inputWindowCap.value = '';
      panel.inputWindowCap.onchange();
      const kept = options.mapCheckWindowCap === 256;
      panel.inputWindowCap.value = '-5';
      panel.inputWindowCap.onchange();
      const noNegative = options.mapCheckWindowCap === 256;
      return (
        applied &&
        kept &&
        noNegative
      );
    } finally {
      options.mapCheckWindowCap = prevCap;
    }
  });
}
function testWindowMinTotalInputClampsAndForwards() {
  return withPanel((panel) => {
    const prevMin = options.mapCheckWindowMinTotalMs;
    const sink = {
      messages: [],
      postMessage(data) {
        this.messages.push(data);
      },
    };
    try {
      const prevMode = options.mode;
      options.mode = 'never';
      feedError(panel, sink);
      options.mode = prevMode;
      // A whole millisecond budget round trips into option, stamped
      // storage (value plus the code base it overrides) and worker
      // message. The stamp is `prevMin`, the live code value the panel
      // saw at construction.
      panel.inputWindowMinTotal.value = '100';
      panel.inputWindowMinTotal.onchange();
      const applied = options.mapCheckWindowMinTotalMs === 100 &&
        localStorage.getItem('rti-window-min-total-ms') === `100|${prevMin}` &&
        sink.messages.some(_ => _.action === 'mapCheckWindowMinTotalMs' && _.value === 100 && _.destination === 'worker');
      // A deliberately typed 0 (ride without any budget) passes,
      // mirroring the open fallback in `minTotalMs()`.
      panel.inputWindowMinTotal.value = '0';
      panel.inputWindowMinTotal.onchange();
      const zeroOk = options.mapCheckWindowMinTotalMs === 0 &&
        localStorage.getItem('rti-window-min-total-ms') === `0|${prevMin}` &&
        sink.messages.some(_ => _.action === 'mapCheckWindowMinTotalMs' && _.value === 0 && _.destination === 'worker');
      // Back to a non zero baseline so the two rejections below are
      // distinguishable: a guard that silently applied the garbage would
      // land on a different value, not on the baseline by luck. Each
      // user edit restamps against the construction base, not the
      // current option value.
      panel.inputWindowMinTotal.value = '250';
      panel.inputWindowMinTotal.onchange();
      const baseline = options.mapCheckWindowMinTotalMs === 250 &&
        localStorage.getItem('rti-window-min-total-ms') === `250|${prevMin}`;
      // Garbage input must not clobber the live budget, and the empty
      // string deserves its own trip: `Number('')` is 0, which would
      // silently turn a half typed field into ride-always windowing.
      panel.inputWindowMinTotal.value = '';
      panel.inputWindowMinTotal.onchange();
      const kept = options.mapCheckWindowMinTotalMs === 250;
      panel.inputWindowMinTotal.value = '-3';
      panel.inputWindowMinTotal.onchange();
      const noNegative = options.mapCheckWindowMinTotalMs === 250;
      return (
        applied &&
        zeroOk &&
        baseline &&
        kept &&
        noNegative
      );
    } finally {
      options.mapCheckWindowMinTotalMs = prevMin;
      localStorage.removeItem('rti-window-min-total-ms');
    }
  });
}
function testStoredTweakSurvivesReloadStaleHealsCodeWins() {
  // One spec for the three-way contract, with no panel construction in
  // the way: the helpers read storage against the live code value
  // directly. A user tweak stamped against the code base survives
  // (storage `250|prevMin`, code still at `prevMin`); a legacy bare
  // number carries no stamp and heals to the code value, so a stale
  // pre-tune entry can never clobber a fresh code default; a moved code
  // default invalidates the stamp, so the code value wins.
  const prevMin = options.mapCheckWindowMinTotalMs;
  return withPanel(() => {
    try {
      localStorage.setItem('rti-window-min-total-ms', `250|${prevMin}`);
      const keptTweak = storedMapCheckWindowMinTotalMs() === 250;
      localStorage.setItem('rti-window-min-total-ms', '100');
      const healedLegacy = storedMapCheckWindowMinTotalMs() === prevMin;
      options.mapCheckWindowMinTotalMs = 20;
      localStorage.setItem('rti-window-min-total-ms', `250|${prevMin}`);
      const codeWins = storedMapCheckWindowMinTotalMs() === 20;
      // Same contract for the cap knob.
      const prevCap = options.mapCheckWindowCap;
      localStorage.setItem('rti-window-cap', `7|${prevCap}`);
      const capKept = storedMapCheckWindowCap() === 7;
      options.mapCheckWindowCap = 4096;
      const capCodeWins = storedMapCheckWindowCap() === 4096;
      options.mapCheckWindowCap = prevCap;
      return (
        keptTweak &&
        healedLegacy &&
        codeWins &&
        capKept &&
        capCodeWins
      );
    } finally {
      options.mapCheckWindowMinTotalMs = prevMin;
      localStorage.removeItem('rti-window-min-total-ms');
      localStorage.removeItem('rti-window-cap');
    }
  });
}
function testLogSizeInputClampsAndRefolds() {
  // A user log size trims the live log on the spot (duplicates first, every
  // key keeps its latest entry) and persists stamped, while garbage input
  // never clobbers the live value.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.setLogMode('full');
      panel.addError(fullAddError('L7', 'quiet', 1, '1', ['one fails']));
      panel.addError(fullAddError('L7', 'hot', false, 'false', ['false fails']));
      panel.addError(fullAddError('L7', 'hot', undefined, 'undef', ['undefined fails']));
      panel.addError(fullAddError('L7', 'hot', false, 'false', ['false fails']));
      if (panel.eventLog.length !== 4) {
        return false;
      }
      panel.inputLogSize.value = '2';
      panel.inputLogSize.onchange();
      const quietKey = 'L7-quiet';
      const hotKey = 'L7-hot';
      const trimmed = panel.maxEventLogSize === 2 &&
        panel.eventLog.length === 2 &&
        panel.eventLog.some((entry) => entry.key === quietKey) &&
        panel.eventLog.some((entry) => entry.key === hotKey) &&
        localStorage.getItem('rti-log-size') === '2|1000';
      panel.inputLogSize.value = '';
      panel.inputLogSize.onchange();
      const kept = panel.maxEventLogSize === 2;
      panel.inputLogSize.value = '-5';
      panel.inputLogSize.onchange();
      const noNegative = panel.maxEventLogSize === 2;
      return trimmed && kept && noNegative;
    } finally {
      options.mode = prevMode;
      panel.maxEventLogSize = storedMaxEventLogSize();
      panel.setLogMode('one');
    }
  });
}
function testResetStorageForgetsPanelSettings() {
  // RESET is the fresh test button: every `rti-*` key goes, URL hash and
  // live options stay. A stale budget entry is gone, so the next stored
  // read falls back to the code value instead of the stale tuning.
  return withPanel((panel) => {
    localStorage.setItem('rti-window-min-total-ms', '100');
    panel.buttonResetStorage.onclick();
    return localStorage.getItem('rti-window-min-total-ms') === null &&
      storedMapCheckWindowMinTotalMs() === options.mapCheckWindowMinTotalMs;
  });
}
function testStateButtonsAreShortVerbsWithReset() {
  // Load/Save live in the toolbar next to Clear (they save breakpoints for
  // the next restart); only RESET stays in the settings menu, so a stale
  // tuning is one click away.
  return withPanel((panel) => {
    const toolbar = panel.toolbar.children
      .filter((_) => _.tag === 'button')
      .map((_) => _.textContent);
    const inToolbar = toolbar.includes('Load') && toolbar.includes('Save');
    const menuLabels = panel.menu.children
      .filter((_) => _.tag === 'div')
      .flatMap((_) => _.children)
      .filter((_) => _.tag === 'button')
      .map((_) => _.textContent);
    return (
      inToolbar &&
      menuLabels.includes('RESET') &&
      !menuLabels.includes('Load') &&
      !menuLabels.includes('Save')
    );
  });
}
/**
 * The title stays short (version only) while the settings menu opens with
 * the full build line: version plus the last stamped commit, so the
 * running build stays attributable without crowding the titlebar.
 * @returns {boolean} True when the title is short and the menu names the commit.
 */
function testPanelTitleShortMenuShowsCommit() {
  return withPanel((panel) => {
    const {version} = RTI_INFO;
    const titleShort = panel.titleText.textContent === `Runtime Type Inspector v${version}`;
    const titleTip = panel.titleText.title === `RTI v${version}`;
    const [buildRow] = panel.menu.children;
    const buildText = textOf(buildRow);
    const buildShown = buildText.includes(`RTI v${version}`) && buildText.includes(commitLabel(RTI_INFO));
    const prev = options.count;
    try {
      options.count = 3;
      panel.updateErrorCount();
      const counted = panel.titleText.textContent === `Runtime Type Inspector v${version} (3)`;
      return titleShort && titleTip && buildShown && counted;
    } finally {
      options.count = prev;
      panel.updateErrorCount();
    }
  });
}
/**
 * Sort header clicks reorder the error rows: one click sorts by the
 * column, a second click flips it. The active header carries an arrow.
 * @returns {boolean} True when loc sorts ascending, then descending on re-click.
 */
function testWarnedHeadersSortOnClick() {
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.addError(fullAddError('Zzz', 'a', 1, '1', ['boom']));
      panel.addError(fullAddError('Aaa', 'b', 2, '2', ['boom']));
      const locHead = () => panel.warnedTable.children[0].children.find((_) => _.dataset?.sort === 'loc');
      const rowLocs = () => panel.warnedTable.children.slice(1).map((_) => textOf(_.children[3]));
      const arrival = rowLocs().join();
      if (arrival !== 'Zzz,Aaa') {
        return false;
      }
      locHead().onclick();
      const asc = rowLocs().join() === 'Aaa,Zzz' && locHead().textContent.includes('▲');
      locHead().onclick();
      const desc = rowLocs().join() === 'Zzz,Aaa' && locHead().textContent.includes('▼');
      return asc && desc;
    } finally {
      options.mode = prevMode;
    }
  });
}
/**
 * A later error settles into the active sort instead of appending out of
 * order behind it.
 * @returns {boolean} True when a new row lands sorted.
 */
function testWarnedSortSurvivesNewErrors() {
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.addError(fullAddError('Zzz', 'a', 1, '1', ['boom']));
      panel.addError(fullAddError('Aaa', 'b', 2, '2', ['boom']));
      panel.warnedTable.children[0].children.find((_) => _.dataset?.sort === 'loc').onclick();
      panel.addError(fullAddError('Mmm', 'c', 3, '3', ['boom']));
      const got = panel.warnedTable.children.slice(1).map((_) => textOf(_.children[3])).join();
      return got === 'Aaa,Mmm,Zzz';
    } finally {
      options.mode = prevMode;
    }
  });
}
function testCheckStatsCheckboxWiresOptionStorageAndWorker() {
  return withPanel((panel) => {
    const prevStats = options.checkStats;
    const sink = {
      messages: [],
      postMessage(data) {
        this.messages.push(data);
      },
    };
    try {
      const prevMode = options.mode;
      options.mode = 'never';
      feedError(panel, sink);
      options.mode = prevMode;
      panel.inputCheckStats.checked = false;
      panel.inputCheckStats.onchange();
      return (
        options.checkStats === false &&
        localStorage.getItem('rti-check-stats') === 'false' &&
        sink.messages.some(_ => _.action === 'checkStats' && _.value === false && _.destination === 'worker')
      );
    } finally {
      options.checkStats = prevStats;
    }
  });
}
function showStats(panel) {
  // The stats table rebuilds only while its window is open: open it like
  // the toolbar Stats button does, so the specs below exercise the live
  // path instead of the cheap hidden skip.
  panel.showStatsWin();
}
function testCheckStatsTableRendersHotspotsSorted() {
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Zzz#checks', 'v', 5);
      recordMapScan('Aaa#scan-heavy', 'v', 50);
      recordMapScan('Bbb#scan-light', 'v', 1);
      showStats(panel);
      const rows = panel.checksTable.children.slice(1);
      return (
        rows.length === 3 &&
        textOf(rows[0]).includes('Aaa#scan-heavy') &&
        textOf(rows[2]).includes('Zzz#checks')
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testCheckStatsHiddenSkipsRebuild() {
  // Error arrivals must not rebuild a table nobody can see: hidden stays
  // cheap (button label only), and opening rebuilds from the same rows.
  return withPanel((panel) => {
    resetCheckStats();
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      recordCheck('Hid#x', 'v', 1);
      panel.addError({
        data: {
          type: 'rti',
          destination: 'ui',
          action: 'addError',
          value: 1,
          expect: 'string',
          loc: 'Hid',
          name: 'x',
          valueToString: '1',
          strings: ['boom'],
          extras: [],
          key: 'Hid-x',
        },
      });
      const skipped = panel.checksTable.children.length === 1;
      showStats(panel);
      const rebuilt = panel.checksTable.children.length === 2 &&
        textOf(panel.checksTable.children[1]).includes('Hid#x');
      return skipped && rebuilt;
    } finally {
      options.mode = prevMode;
      resetCheckStats();
    }
  });
}
function testCheckStatsResetButtonEmptiesTable() {
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Rst#x', 'v', 1);
      showStats(panel);
      if (panel.checksTable.children.length !== 2) {
        return false;
      }
      panel.buttonResetCheckStats.onclick();
      return getCheckStats().length === 0 && panel.checksTable.children.length === 1;
    } finally {
      resetCheckStats();
    }
  });
}
function testAllRowsAlwaysRender() {
  // No row is ever folded into a trailer: the table renders every loc,
  // so a hotspot cannot hide behind a "+ N more not shown" line no user
  // can expand.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      for (let i = 0; i < 205; i++) {
        recordCheck(`Flood#${i}`, 1);
      }
      showStats(panel);
      const rows = panel.checksTable.children.slice(1);
      return rows.length === 205 && rows.every(_ => !textOf(_).includes('more locs'));
    } finally {
      resetCheckStats();
    }
  });
}
function testLogMetaCarriesWindowSettings() {
  return withPanel((panel) => {
    const prevWindowed = options.windowedChecks;
    const prevCap = options.mapCheckWindowCap;
    const prevMin = options.mapCheckWindowMinTotalMs;
    const prevStats = options.checkStats;
    try {
      options.windowedChecks = true;
      options.mapCheckWindowCap = 256;
      options.mapCheckWindowMinTotalMs = 250;
      options.checkStats = false;
      const meta = panel.getLogMeta();
      return (
        meta.settings.windowedChecks === true &&
        meta.settings.mapCheckWindowCap === 256 &&
        meta.settings.mapCheckWindowMinTotalMs === 250 &&
        meta.settings.checkStats === false
      );
    } finally {
      options.windowedChecks = prevWindowed;
      options.mapCheckWindowCap = prevCap;
      options.mapCheckWindowMinTotalMs = prevMin;
      options.checkStats = prevStats;
    }
  });
}
function testLogMetaCountsKeptOfReported() {
  // The download header says what the file holds: folded entries kept of
  // the full reports received, so "5 of 114" reads honestly next to the
  // capped `errors` array. Clear resets the received count with the log.
  return withPanel((panel) => {
    const prevMode = options.mode;
    options.mode = 'never';
    try {
      panel.setLogMode('full');
      panel.addError(fullAddError('L7', 'first', 1, '1', ['one fails']));
      panel.addError(fullAddError('L7', 'second', 2, '2', ['two fails']));
      panel.setLogMode('one');
      const meta = panel.getLogMeta();
      const counts = (
        meta.counts.events === 2 &&
        meta.counts.loggedReports === 2 &&
        meta.counts.distinctWarnings === 2 &&
        meta.counts.logSize === panel.maxEventLogSize
      );
      if (!counts) {
        return false;
      }
      panel.clear();
      const cleared = panel.getLogMeta().counts;
      return (
        cleared.events === 0 &&
        cleared.loggedReports === 0 &&
        cleared.distinctWarnings === 0
      );
    } finally {
      options.mode = prevMode;
      panel.setLogMode('one');
    }
  });
}
function testStatsWinHiddenByDefault() {
  // The stats window is a separate box, hidden until the Stats button
  // opens it, and it never sits inside the panel body.
  return withPanel((panel) => {
    return (
      panel.statsWin !== null &&
      panel.statsWinHidden === true &&
      panel.statsWin.style.display === 'none' &&
      panel.body.children.length === 1
    );
  });
}
/**
 * Finds a button by its label anywhere under a node, depth first.
 * @param {*} node - Subtree to search.
 * @param {string} label - Exact button text to match.
 * @returns {*} The button node, or null.
 */
function findButtonByLabel(node, label) {
  if (!node || typeof node === 'string') {
    return null;
  }
  if (node.tag === 'button' && node.textContent === label) {
    return node;
  }
  for (const child of node.children ?? []) {
    const found = findButtonByLabel(child, label);
    if (found) {
      return found;
    }
  }
  return null;
}
function testStatsButtonSitsInToolbarAndOpensWindow() {
  // Regression: the Stats button was created after the toolbar consumed
  // it, so it never reached the DOM and there was no way to open the
  // window at all. The button must live in the toolbar AND its click must
  // open the stats window — walking the DOM, not the instance property,
  // since the property exists even when the render dropped the node.
  return withPanel((panel) => {
    const btn = findButtonByLabel(panel.toolbar, 'Stats');
    if (!btn) {
      return false;
    }
    btn.onclick();
    const opened = panel.statsWinHidden === false && panel.statsWin.style.display !== 'none';
    btn.onclick();
    const toggled = panel.statsWinHidden === true;
    return opened && toggled;
  });
}
function testStatsWinOpensPopulatesAndCloses() {
  return withPanel((panel) => {
    try {
      recordCheck('W#x', 'v', 1);
      panel.buttonStats.onclick();
      const shown = panel.statsWin.style.display !== 'none' && panel.statsWinHidden === false;
      const rows = panel.checksTable.children.slice(1);
      const populated = rows.length === 1 && textOf(rows[0]).includes('W#x');
      panel.hideStatsWin();
      const hidden = panel.statsWin.style.display === 'none' && panel.statsWinHidden === true;
      return (
        shown &&
        populated &&
        hidden
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testStatsButtonShowsSkippedCount() {
  // The toolbar button names each nonzero skip kind with its own count:
  // plain `Stats` with nothing skipped or suppressed, `Stats (2 skipped,
  // 1 suppressed)` once both accumulate, either part omitted when zero,
  // and back to plain after reset. Rides and suppressions are different
  // phenomena, so the label keeps them separate instead of folding them
  // into one number. The count rides along every stats refresh, so no
  // separate update path can drift out of sync.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      showStats(panel);
      const plain = panel.buttonStats.textContent === 'Stats' &&
        panel.buttonStats.title === 'Check stats (hotspots)';
      recordMapRide('B#x', 'v');
      recordMapRide('B#x', 'v');
      showStats(panel);
      const ridesOnly = panel.buttonStats.textContent === 'Stats (2 skipped)';
      recordSkip('B#y', 'v');
      showStats(panel);
      const both = panel.buttonStats.textContent === 'Stats (2 skipped, 1 suppressed)' &&
        panel.buttonStats.title === 'Check stats (hotspots): 2 skipped, 1 suppressed';
      resetCheckStats();
      recordSkip('B#z', 'v');
      showStats(panel);
      const suppressedOnly = panel.buttonStats.textContent === 'Stats (1 suppressed)';
      resetCheckStats();
      showStats(panel);
      const cleared = panel.buttonStats.textContent === 'Stats';
      return (
        plain &&
        ridesOnly &&
        both &&
        suppressedOnly &&
        cleared
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testStatsWinToggleCycles() {
  return withPanel((panel) => {
    panel.toggleStatsWin();
    const open = panel.statsWinHidden === false;
    panel.toggleStatsWin();
    return open && panel.statsWinHidden === true;
  });
}
function testStatsLocCellIsButtonWithTitle() {
  // Every row renders as a clickable button carrying the full row key
  // (loc plus parameter name) in both its visible text and its tooltip,
  // so cryptic names like `get` can be inspected (click shows the call
  // stack, logs + copies the key) instead of being guessed; the tooltip
  // additionally promises that behavior.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('get', 'v', 1);
      showStats(panel);
      const [cell] = panel.checksTable.children[1].children;
      const [btn] = cell.children;
      return (
        btn.tag === 'button' &&
        btn.textContent === 'get v' &&
        btn.title.startsWith('get v') &&
        btn.title.length > 'get v'.length
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testStatsTableShowsSkippedPercent() {
  // Skipped % is rides/(rides+scans): how often a windowed map check
  // rode instead of scanning. Suppressed checks stay out of the ratio:
  // they never validate and imply no spend, so they get their own column
  // instead of inflating the ride share. Rows without map activity show
  // a dash rather than a bogus 0%.
  return withPanel((panel) => {
    const prevWindowed = options.windowedChecks;
    resetCheckStats();
    try {
      options.windowedChecks = true;
      // 3 rides + 1 scan: 75% skipped; 1 suppression on its own row.
      recordMapRide('Skp#m', 'v');
      recordMapRide('Skp#m', 'v');
      recordMapRide('Skp#m', 'v');
      recordSkip('Skp#s', 'v');
      recordMapScan('Skp#m', 'v', 1);
      // A suppressed check on a riding row must not leak into the ride
      // count: the Skipped column answers the spend question (rides need
      // 100ms of prior scan time), suppressions never imply spend.
      recordSkip('Skp#m', 'v');
      // No map activity at all: dash.
      recordCheck('Flat#x', 'v', 1);
      showStats(panel);
      return (
        statsCell(panel, 'Skp#m', 'skipPct') === '75.0%' &&
        statsCell(panel, 'Flat#x', 'skipPct') === '—' &&
        statsCell(panel, 'Skp#m', 'skipped') === '3' &&
        statsCell(panel, 'Skp#m', 'suppressed') === '1' &&
        statsCell(panel, 'Skp#s', 'suppressed') === '1'
      );
    } finally {
      options.windowedChecks = prevWindowed;
      resetCheckStats();
    }
  });
}
function testStatsTableFormatsCompactTimes() {
  // Raw float noise (like 1.8000000009778887) must never reach the
  // table: sub-millisecond totals show as microseconds, bigger ones as
  // milliseconds. Cells look up their column by id, so the conditional
  // Skipped columns cannot shift them.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordMapScan('Fmt#tiny', 'v', 0.0004);      // 0.4µs -> "0.4µs"
      recordMapScan('Fmt#mid', 'v', 2.345);        // ms -> "2.35ms"
      recordMapScan('Fmt#big', 'v', 42.6);         // ms -> "42.6ms"
      showStats(panel);
      return (
        statsCell(panel, 'Fmt#tiny', 'scanMs') === '0.4µs' &&
        statsCell(panel, 'Fmt#mid', 'scanMs') === '2.35ms' &&
        statsCell(panel, 'Fmt#big', 'scanMs') === '42.6ms'
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testNeverRanTimeCellsShowDash() {
  // Honest zeros: "0µs" is only for counters that ran but measured
  // nothing; a counter that never ran shows a dash. A check-only loc
  // has no scan data, a scan-only loc has no check data.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Chk#only', 'v', 1);
      recordMapScan('Scn#only', 'v', 2);
      showStats(panel);
      return (
        statsCell(panel, 'Chk#only', 'scanMs') === '—' &&
        statsCell(panel, 'Chk#only', 'maxScanMs') === '—' &&
        statsCell(panel, 'Scn#only', 'checkMs') === '—' &&
        statsCell(panel, 'Scn#only', 'maxCheckMs') === '—' &&
        statsCell(panel, 'Scn#only', 'scanMs') === '2.00ms'
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testKindColumnNamesWalkKind() {
  // One Kind column names what the parameter walked: map, set, array or
  // object. No container walk, no kind: the dash, same honest rule as
  // the time columns.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Kind#plain', 'v', 1);
      recordSetScan('Kind#set', 'v', 3);
      recordArrayScan('Kind#array', 'v', 4);
      recordObjectScan('Kind#object', 'v', 5);
      recordMapScan('Kind#map', 'v', 6);
      showStats(panel);
      return (
        statsCell(panel, 'Kind#plain', 'kind') === '—' &&
        statsCell(panel, 'Kind#set', 'kind') === 'set' &&
        statsCell(panel, 'Kind#array', 'kind') === 'array' &&
        statsCell(panel, 'Kind#object', 'kind') === 'object' &&
        statsCell(panel, 'Kind#map', 'kind') === 'map'
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testWalkColumnsUnifyContainerTime() {
  // One Walks column counts every container walk, one Walk time column
  // totals them: a Set walk of 3ms and a Map scan of 50ms read 1 walk /
  // 3.00ms and 1 walk / 50.0ms in the SAME columns, whatever the kind.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordSetScan('Kind#set', 'v', 3);
      recordMapScan('Kind#map', 'v', 50);
      showStats(panel);
      return (
        statsCell(panel, 'Kind#set', 'scans') === '1' &&
        statsCell(panel, 'Kind#set', 'scanMs') === '3.00ms' &&
        statsCell(panel, 'Kind#set', 'maxScanMs') === '3.00ms' &&
        statsCell(panel, 'Kind#map', 'scans') === '1' &&
        statsCell(panel, 'Kind#map', 'scanMs') === '50.0ms' &&
        statsCell(panel, 'Kind#map', 'maxScanMs') === '50.0ms'
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testWalkTimeSortsAcrossKinds() {
  // Walk time is one sort key across kinds: sorting by it puts the
  // 50ms map row above the 40ms array row, whatever walked them.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordMapScan('Kind#mapheavy', 'v', 50);
      recordArrayScan('Kind#arrayheavy', 'v', 40);
      panel.checksSort = {
        id: 'scanMs',
        desc: true,
      };
      showStats(panel);
      const first = textOf(panel.checksTable.children[1]).includes('Kind#mapheavy');
      return first;
    } finally {
      resetCheckStats();
      panel.checksSort = {
        id: 'scanMs',
        desc: true,
      };
    }
  });
}
function testSkippedColumnsFollowWindowing() {
  // The Skipped columns answer a windowing question, so they only render
  // while windowing is on: with it off every value would be a confusing
  // wall of zeros, with it on they explain the savings. All three (rides,
  // suppressed, ratio) follow the flag together.
  return withPanel((panel) => {
    const prevWindowed = options.windowedChecks;
    resetCheckStats();
    try {
      options.windowedChecks = false;
      recordCheck('Off#x', 'v', 1);
      showStats(panel);
      const hidden = statsColIndex(panel, 'skipped') === -1 &&
        statsColIndex(panel, 'suppressed') === -1 &&
        statsColIndex(panel, 'skipPct') === -1 &&
        panel.checksTable.children[1].children.length === 8;
      options.windowedChecks = true;
      showStats(panel);
      const shown = statsColIndex(panel, 'skipped') !== -1 &&
        statsColIndex(panel, 'suppressed') !== -1 &&
        statsColIndex(panel, 'skipPct') !== -1 &&
        panel.checksTable.children[1].children.length === 11;
      return hidden && shown;
    } finally {
      options.windowedChecks = prevWindowed;
      resetCheckStats();
    }
  });
}
/**
 * HTMLCollection-shaped children stand-in (indexed slots + length +
 * iterator, deliberately no array methods), so specs can prove
 * production code survives the real live collection instead of only the
 * fake's plain arrays.
 * @param {object[]} cells - Child nodes to expose.
 * @returns {object} The stand-in.
 */
function collectionShaped(cells) {
  const shaped = {
    length: cells.length,
    [Symbol.iterator]: Array.prototype.values.bind(cells),
  };
  cells.forEach((cell, i) => {
    shaped[i] = cell;
  });
  return shaped;
}
function testStatsRebuildToleratesRealDomChildren() {
  // Regression: `updateCheckStats` called `head.children.forEach`, but a
  // real browser's `children` is an HTMLCollection with no array methods,
  // so opening Stats crashed the panel while the suite (plain arrays)
  // stayed green. Swapping the table's and header's children for
  // collection-shaped stand-ins must still rebuild and sort.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Zzz#checks', 'v', 5);
      recordMapScan('Aaa#scan-heavy', 'v', 50);
      showStats(panel);
      const table = panel.checksTable;
      table.children = collectionShaped(table.children.slice());
      table.children[0].children = collectionShaped(table.children[0].children.slice());
      showStats(panel);
      const rows = Array.prototype.slice.call(table.children, 1);
      return rows.length === 2 && textOf(rows[0]).includes('Aaa#scan-heavy');
    } finally {
      resetCheckStats();
    }
  });
}
function testStatsHeadersSortOnClick() {
  // Headers are not decoration: clicking one re-sorts the table by that
  // column, clicking again flips the direction, and the active header
  // carries an arrow so the order is visible, not guessed. Columns are
  // found by sort id, so conditional columns cannot shift them.
  const clickHead = (panel, id) => {
    const [head] = panel.checksTable.children;
    head.children[statsColIndex(panel, id)].onclick();
  };
  const headText = (panel, id) => {
    const [head] = panel.checksTable.children;
    return head.children[statsColIndex(panel, id)].textContent;
  };
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Zzz#checks', 'v', 5);
      recordMapScan('Aaa#scan-heavy', 'v', 50);
      recordMapScan('Bbb#scan-light', 'v', 1);
      panel.checksSort = {
        id: 'scanMs',
        desc: true,
      };
      showStats(panel);
      const firstByScan = textOf(panel.checksTable.children[1]).includes('Aaa#scan-heavy');
      const scanArrow = headText(panel, 'scanMs').includes('▼');
      // Click Loc: alphabetical ascending.
      clickHead(panel, 'loc');
      const byLoc = textOf(panel.checksTable.children[1]).includes('Aaa#scan-heavy') &&
        textOf(panel.checksTable.children[1]) < textOf(panel.checksTable.children[2]);
      const locArrow = headText(panel, 'loc').includes('▲');
      // Click Loc again: flipped to descending.
      clickHead(panel, 'loc');
      const flipped = textOf(panel.checksTable.children[1]).includes('Zzz#checks') &&
        headText(panel, 'loc').includes('▼');
      return (
        firstByScan &&
        scanArrow &&
        byLoc &&
        locArrow &&
        flipped
      );
    } finally {
      resetCheckStats();
      panel.checksSort = {
        id: 'scanMs',
        desc: true,
      };
    }
  });
}
function testStatsWinMaximizesViaSharedCore() {
  // The stats window is a real window: maximize fills the viewport and
  // restore brings back the exact pre-maximize geometry, through the same
  // core as the panel and compare windows.
  return withPanel((panel) => {
    panel.showStatsWin();
    try {
      const el = panel.statsWin;
      const {width} = el.style;
      const {height} = el.style;
      panel.toggleStatsMaximize();
      const maximized = el.dataset.maximized === 'true' &&
        el.classList.contains('rti-maximized') &&
        panel.statsWinBtnMax.textContent === '❐';
      panel.toggleStatsMaximize();
      const restored = el.dataset.maximized === undefined &&
        !el.classList.contains('rti-maximized') &&
        el.style.width === width && el.style.height === height &&
        panel.statsWinBtnMax.textContent === '□';
      return maximized && restored;
    } finally {
      panel.hideStatsWin();
    }
  });
}
function testStatsWinCaptionHasMinMaxClose() {
  // Every window carries the same caption row: hide, maximize, close.
  // The stats window used to ship close-only, the forgotten-feature
  // pattern the shared core exists to kill.
  return withPanel((panel) => {
    panel.showStatsWin();
    try {
      const [titlebar] = panel.statsWin.children;
      const caption = titlebar.children.find((_) => _.className === 'rti-caption');
      const labels = caption.children.map(_ => _.textContent);
      return labels.join(',') === '_,□,×';
    } finally {
      panel.hideStatsWin();
    }
  });
}
/**
 * Header cell index of a stats column by its id, -1 when hidden (the
 * Skipped columns only render with windowing on).
 * @param {object} panel - The panel.
 * @param {string} id - Column id from `CHECKS_COLS`.
 * @returns {number} Header index, or -1.
 */
function statsColIndex(panel, id) {
  const [head] = panel.checksTable.children;
  for (let i = 0; i < head.children.length; i++) {
    if (head.children[i].dataset.sort === id) {
      return i;
    }
  }
  return -1;
}
/**
 * Text of one stats cell, located by column id and the row whose loc
 * cell matches, instead of brittle positional assumptions about sort
 * order or detail rows.
 * @param {object} panel - The panel.
 * @param {string} loc - Row key to find.
 * @param {string} id - Column id to read.
 * @returns {string} Cell text.
 */
function statsCell(panel, loc, id) {
  const idx = statsColIndex(panel, id);
  const rows = panel.checksTable.children.slice(1);
  const row = rows.find(_ => _.className !== 'rti-checks-loc-detail' && textOf(_.children[0]).includes(loc));
  if (idx === -1 || row === undefined) {
    throw new Error(`statsCell> no ${id} cell for ${loc}`);
  }
  return row.children[idx].textContent;
}
function testStatsHeaderCellsCarryTooltips() {
  // Each header cell explains its own column on hover, so a reader never
  // has to guess what a number means while looking at it. Header and
  // tooltip come from one column definition each, keyed by a sort id the
  // spec can read structurally.
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Tip#x', 'v', 1);
      showStats(panel);
      const [header] = panel.checksTable.children;
      const ids = [];
      for (let i = 0; i < header.children.length; i++) {
        ids.push(header.children[i].dataset.sort);
      }
      return (
        header.children.length === ids.length &&
        Array.prototype.every.call(header.children, _ => typeof _.title === 'string' && _.title.length > 0) &&
        new Set(ids).size === ids.length &&
        ids.includes('scanMs') &&
        ids.includes('loc')
      );
    } finally {
      resetCheckStats();
    }
  });
}
function testStatsLocClickShowsCallStack() {
  // Clicking a loc must answer "where is this?" where the user looks: a
  // detail row opens right under the clicked row, a second click closes
  // it again, and a rebuild keeps it open (refresh must not yank away
  // what the user just opened).
  return withPanel((panel) => {
    resetCheckStats();
    try {
      recordCheck('Where#x', 'v', 1);
      showStats(panel);
      const [btn] = panel.checksTable.children[1].children[0].children;
      btn.onclick();
      const [, , detail] = panel.checksTable.children;
      const shown = detail.className === 'rti-checks-loc-detail' &&
        textOf(detail).includes('Where#x') &&
        textOf(detail).includes('recordCheck');
      btn.onclick();
      const toggled = panel.checksTable.children.length === 2;
      btn.onclick();
      showStats(panel);
      const kept = panel.checksTable.children.length === 3 &&
        panel.checksTable.children[2].className === 'rti-checks-loc-detail';
      panel.buttonResetCheckStats.onclick();
      const reset = panel.checksTable.children.length === 1;
      return (
        shown &&
        toggled &&
        kept &&
        reset
      );
    } finally {
      resetCheckStats();
    }
  });
}
const tests = [
  testOpenFocusDedupe,
  testMinimizeRestoreTaskbar,
  testCloseDestroys,
  testEscClosesTopmost,
  testClearClosesWindows,
  testSingletonNoStacking,
  testStaleInstanceIgnoresEvents,
  testClickBringsToFront,
  testTaskbarEntryFrontsOrRestores,
  testTaskbarPressKeepsButtonAlive,
  testDragCannotLoseWindow,
  testResizeKeepsCaptionOnScreen,
  testStaleGeometryClampedToViewport,
  testViewportShrinkRevivesWindows,
  testPanelStartPositions,
  testPanelStartCenter,
  testPanelPositionMenu,
  testPersistedPositionWinsOverStart,
  testSecondInstantiationStillFetchesErrors,
  testCorpsePanelRebuildsLive,
  testPreLoadTwinEntryHandsBackSinglePanel,
  testLocalSourceKeepsBareKeyAndLoc,
  testForeignSourceKeysAndTagsRow,
  testShowRestoresFlexColumn,
  testClearResetsErrorCount,
  testRtiEntryFocusesPanelWithCount,
  testTaskbarActiveFollowsFront,
  testOutsideClickClearsAll,
  testPanelClickFrontsOverCompares,
  testActiveTitleFollowsClick,
  testCompareWindowsResizable,
  testPanelResizersSitOutside,
  testCompareWindowAllowsOutsideResizers,
  testPanelMaximizeRestore,
  testCompareMaximizeRestore,
  testGrabActivatesWindow,
  testPointerdownFronts,
  testTaskbarAlwaysVisible,
  testCompareActualShowsTree,
  testCompareActualBatches,
  testActualMapFailureHighlighted,
  testActualNestedFailureExpands,
  testActualSetFailureHighlighted,
  testActualFailuresRevealPastBatch,
  testActualSnapshotMapHighlighted,
  testActualWholeBlockFailure,
  testActualOtherTypesRender,
  testActualBranchHeaders,
  testActualCustomClassHighlighted,
  testRepeatBumpsHitsWithoutLogChurn,
  testCoalescedDeltaBumpsHitsAndCount,
  testRepeatUnknownKeyDropped,
  testClearResetsReportedKeys,
  testUnknownActionWarnsInsteadOfThrowing,
  testDuplicateDeliveryWarnsOnce,
  testSamishFullReportsFoldIntoOneLogEntry,
  testRepeatDeltaSyncsFoldedLogHits,
  testDistinctKeysLogSeparately,
  testValuesModeKeepsOneEntryPerValue,
  testFullModeLogsEveryReport,
  testLogModeButtonsFlipFolding,
  testModeSwitchRefoldsAccumulatedLog,
  testFullOverflowToOneKeepsEveryKey,
  testFullCapDropsOldestDistinctKeys,
  testDatalessMessageIgnored,
  testTransmittedStackPreferred,
  testMissingStackFallsBack,
  testTypeTreeSetRootWarns,
  testActualCompareHighlightsMap,
  testDeadPopoutReattachesOnReopen,
  testForeignDocumentReattachesOnReopen,
  testShowRecoversStrandedPanel,
  testPopoutDragUsesOwnDocument,
  testPopoutResizeUsesOwnDocument,
  testRowCopyButtonCopies,
  testRowCopyMarkResetsOnRefresh,
  testCopyLogButtonGone,
  testPopoutOpensBlankWindow,
  testSaveGeometrySkipsPopout,
  testPageshowRecoversStrandedPanel,
  testWindowedCheckboxWiresOptionStorageAndWorker,
  testWindowCapInputClampsAndForwards,
  testLogSizeInputClampsAndRefolds,
  testWindowMinTotalInputClampsAndForwards,
  testCheckStatsCheckboxWiresOptionStorageAndWorker,
  testStoredTweakSurvivesReloadStaleHealsCodeWins,
  testResetStorageForgetsPanelSettings,
  testStateButtonsAreShortVerbsWithReset,
  testPanelTitleShortMenuShowsCommit,
  testWarnedHeadersSortOnClick,
  testWarnedSortSurvivesNewErrors,
  testCheckStatsTableRendersHotspotsSorted,
  testCheckStatsHiddenSkipsRebuild,
  testCheckStatsResetButtonEmptiesTable,
  testAllRowsAlwaysRender,
  testLogMetaCarriesWindowSettings,
  testLogMetaCountsKeptOfReported,
  testStatsWinHiddenByDefault,
  testStatsButtonSitsInToolbarAndOpensWindow,
  testStatsButtonShowsSkippedCount,
  testStatsWinOpensPopulatesAndCloses,
  testStatsWinToggleCycles,
  testStatsLocCellIsButtonWithTitle,
  testStatsRebuildToleratesRealDomChildren,
  testStatsHeadersSortOnClick,
  testStatsWinMaximizesViaSharedCore,
  testStatsWinCaptionHasMinMaxClose,
  testStatsHeaderCellsCarryTooltips,
  testStatsLocClickShowsCallStack,
  testStatsTableShowsSkippedPercent,
  testStatsTableFormatsCompactTimes,
  testNeverRanTimeCellsShowDash,
  testSkippedColumnsFollowWindowing,
  testKindColumnNamesWalkKind,
  testWalkColumnsUnifyContainerTime,
  testWalkTimeSortsAcrossKinds,
];
export {tests};
