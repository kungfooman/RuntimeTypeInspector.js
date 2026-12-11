import {FakeElement} from './FakeElement.js';
import {FakeNode} from './FakeNode.js';
import {FakeText} from './FakeText.js';
/**
 * Installs the fake browser globals `Warning` needs, returning a restore fn.
 * Page slots (`getElementById`, `body`), `window`, and `location` ride
 * along so DOM building UIs like the ACE Type Explorer run headless too.
 * @returns {Function} Restore.
 */
function installFakeBrowser() {
  const saved = {};
  for (const key of ['document', 'window', 'location', 'Node']) {
    saved[key] = globalThis[key];
  }
  globalThis.Node = FakeNode;
  const ids = {};
  const docListeners = {};
  globalThis.document = {
    createElement: (tag) => new FakeElement(tag),
    createTextNode: (text) => new FakeText(text),
    getElementById: (id) => (ids[id] ??= new FakeElement('div')),
    body: new FakeElement('body'),
    addEventListener: (type, fn) => {
      (docListeners[type] ??= []).push(fn);
    },
    removeEventListener: (type, fn) => {
      docListeners[type] = (docListeners[type] ?? []).filter((_) => _ !== fn);
    },
    fire: (type, event = {}) => {
      for (const fn of docListeners[type] ?? []) {
        fn({target: globalThis.document.body, ...event});
      }
    },
  };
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
  globalThis.location = {hash: '', href: 'http://localhost/', search: ''};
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
export {installFakeBrowser};
