import {valueKeys} from './valueKeys.js';
// Plain objects read their own enumerable keys in insertion order.
function testPlainObjectKeys() {
  const keys = valueKeys({
    a: 1,
    b: 2,
  });
  return (
    keys.length === 2 &&
    keys[0] === 'a' &&
    keys[1] === 'b'
  );
}
// Arrays stay flat: prototype members like `push` must not become keys,
// because a homomorphic mapping over an array is an array type in tsc.
function testArrayKeysStayFlat() {
  const value = [1, 2];
  const keys = valueKeys(value);
  return (
    keys.length === 2 &&
    keys.includes('0') &&
    keys.includes('1')
  );
}
// Class instances include prototype methods (minus `constructor`, minus
// `Object.prototype` members), matching what `keyof` sees in tsc.
function testPrototypeChainKeys() {
  class Widget {
    constructor() {
      this.name = 'w';
    }
    render() {
      return this.name;
    }
  }
  const keys = valueKeys(new Widget());
  return (
    keys.includes('name') &&
    keys.includes('render') &&
    !keys.includes('constructor') &&
    !keys.includes('toString')
  );
}
// Null-prototype objects and shadowing own `constructor` keys keep working.
function testNullPrototypeKeys() {
  const bare = Object.create(null);
  bare.a = 1;
  const shadowed = {
    constructor: 1,
  };
  return (
    valueKeys(bare).join(',') === 'a' &&
    valueKeys(shadowed).includes('constructor')
  );
}
// Primitives and nullish values supply no keys.
function testPrimitiveKeysEmpty() {
  return (
    valueKeys(1).length === 0 &&
    valueKeys('x').length === 0 &&
    valueKeys(null).length === 0 &&
    valueKeys(undefined).length === 0
  );
}
export const tests = [
  testPlainObjectKeys,
  testArrayKeysStayFlat,
  testPrototypeChainKeys,
  testNullPrototypeKeys,
  testPrimitiveKeysEmpty,
];
