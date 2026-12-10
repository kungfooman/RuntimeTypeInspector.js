/**
 * Minimal DOM node for Warning/DisplayAnything rendering: props land as
 * plain fields, children append, `innerHTML` keeps its markup for dumps.
 */
class FakeNode {
  constructor() {
    this.children = [];
    this.style = {};
    this.dataset = {};
    this.classList = {add: () => {}, remove: () => {}};
    this.listeners = {};
  }
  append(...nodes) {
    for (const node of nodes.flat(Infinity)) {
      if (node === undefined || node === null || node === false) {
        continue;
      }
      this.children.push(node);
    }
  }
  appendChild(node) {
    this.append(node);
    return node;
  }
  removeChild(node) {
    const index = this.children.indexOf(node);
    if (index !== -1) {
      this.children.splice(index, 1);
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
    return node;
  }
  set innerHTML(html) {
    this.children = [];
    this.html = String(html);
  }
  get innerHTML() {
    return this.html ?? '';
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  contains(node) {
    if (node === this) {
      return true;
    }
    return this.children.some((child) => child instanceof FakeNode && child.contains(node));
  }
  scrollIntoView() {}
  addEventListener(type, fn) {
    (this.listeners[type] ??= []).push(fn);
  }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] ?? []).filter((_) => _ !== fn);
  }
  fire(type, event = {}) {
    const full = {target: this, ...event};
    // Like a real dispatch, the on-event property fires alongside listeners.
    const property = this['on' + type];
    if (typeof property === 'function') {
      property.call(this, full);
    }
    for (const fn of this.listeners[type] ?? []) {
      fn(full);
    }
  }
}
export {FakeNode};
