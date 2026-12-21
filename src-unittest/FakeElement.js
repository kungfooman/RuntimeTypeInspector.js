import {FakeNode} from './FakeNode.js';
/**
 * Minimal DOM element: a `FakeNode` so `createElement` has something to
 * return. Carries its tag plus a string-coerced `value` like a real input.
 */
class FakeElement extends FakeNode {
  constructor(tag) {
    super();
    this.tag = tag;
  }
  set value(next) {
    this._value = next === null ? '' : String(next);
  }
  get value() {
    return this._value ?? '';
  }
}
export {FakeElement};
