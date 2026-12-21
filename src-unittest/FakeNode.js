/**
 * Minimal DOM node for Warning/DisplayAnything rendering: props land as
 * plain fields, children append, `innerHTML` keeps its markup for dumps.
 * Like a real node it knows its parent, so moved nodes leave their old
 * parent, and `textContent` reads and replaces the text of its children.
 */
class FakeNode {
  constructor() {
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.dataset = {};
    this.classList = {
      add: (...names) => {
        const kept = this.classNames().filter((name) => !names.includes(name));
        this.className = [...kept, ...names].join(' ');
      },
      remove: (...names) => {
        const kept = this.classNames().filter((name) => !names.includes(name));
        this.className = kept.join(' ');
      },
      toggle: (name, force) => {
        let on = !this.classList.contains(name);
        if (force !== undefined) {
          on = force;
        }
        if (on) {
          this.classList.add(name);
        } else {
          this.classList.remove(name);
        }
        return on;
      },
      contains: (name) => this.classNames().includes(name),
    };
    this.listeners = {};
  }
  classNames() {
    if (typeof this.className !== 'string') {
      return [];
    }
    return this.className.split(' ').filter((name) => name !== '');
  }
  adopt(node) {
    if (node instanceof FakeNode) {
      if (node.parentNode !== null) {
        node.parentNode.removeChild(node);
      }
      node.parentNode = this;
    }
    return node;
  }
  append(...nodes) {
    for (const node of nodes.flat(Infinity)) {
      if (node === undefined || node === null || node === false) {
        continue;
      }
      this.children.push(this.adopt(node));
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
    if (node instanceof FakeNode) {
      node.parentNode = null;
    }
    return node;
  }
  remove() {
    if (this.parentNode !== null) {
      this.parentNode.removeChild(this);
    }
  }
  replaceWith(...nodes) {
    const parent = this.parentNode;
    if (parent === null) {
      return;
    }
    const fresh = nodes.flat(Infinity).filter((node) => node !== this);
    fresh.forEach((node) => {
      parent.adopt(node);
    });
    const index = parent.children.indexOf(this);
    parent.children.splice(index, 1, ...fresh);
    this.parentNode = null;
  }
  insertBefore(node, ref) {
    if (node === undefined || node === null || node === false) {
      return node;
    }
    this.adopt(node);
    const at = ref ? this.children.indexOf(ref) : -1;
    if (at === -1) {
      this.children.push(node);
    } else {
      this.children.splice(at, 0, node);
    }
    return node;
  }
  set innerHTML(html) {
    this.replaceChildren();
    this.html = String(html);
  }
  get innerHTML() {
    return this.html ?? '';
  }
  // Like the DOM, setting the text drops every child for one text child.
  set textContent(text) {
    this.replaceChildren();
    if (text !== null && text !== undefined && text !== '') {
      this.children.push(String(text));
    }
  }
  get textContent() {
    return this.children.map((child) => {
      if (typeof child === 'string') {
        return child;
      }
      if (typeof child.text === 'string') {
        return child.text;
      }
      return child.textContent ?? '';
    }).join('');
  }
  replaceChildren(...nodes) {
    this.children.forEach((child) => {
      if (child instanceof FakeNode) {
        child.parentNode = null;
      }
    });
    this.children = [];
    this.append(...nodes);
  }
  contains(node) {
    if (node === this) {
      return true;
    }
    return this.children.some((child) => child instanceof FakeNode && child.contains(node));
  }
  // Matches the simple selectors the pages use: a tag, classes, or both,
  // like `button`, `.crumb`, `.crumb.active` or `span.dig-toggle`.
  matches(selector) {
    const [tag, ...classes] = selector.split('.');
    if (tag !== '' && tag !== this.tag) {
      return false;
    }
    return classes.every((name) => this.classList.contains(name));
  }
  querySelectorAll(selector) {
    const found = [];
    const walk = (node) => {
      node.children.forEach((child) => {
        if (!(child instanceof FakeNode)) {
          return;
        }
        if (child.matches(selector)) {
          found.push(child);
        }
        walk(child);
      });
    };
    walk(this);
    return found;
  }
  querySelector(selector) {
    const [first] = this.querySelectorAll(selector);
    return first ?? null;
  }
  closest(selector) {
    let node = this;
    while (node instanceof FakeNode) {
      if (node.matches(selector)) {
        return node;
      }
      node = node.parentNode;
    }
    return null;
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
