import {memberKeyName} from './memberKeyName.js';
// Quoted keys strip to their value, so lib-style `"click": Event`
// keeps its name instead of collapsing to `any`.
function testQuotedKeyStripsQuotes() {
  const key = {
    type: 'StringLiteral',
    value: 'click',
  };
  const actual = memberKeyName(key, () => 'should-not-run');
  return actual === 'click';
}
// Numeric keys stringify, so index-like members keep a stable name.
function testNumericKeyStringifies() {
  const key = {
    type: 'NumericLiteral',
    value: 0,
  };
  const actual = memberKeyName(key, () => 'should-not-run');
  return actual === '0';
}
// Anything else delegates to the converter, so identifiers render
// exactly like the caller would spell them.
function testOtherKeysDelegate() {
  const key = {
    type: 'Identifier',
    name: 'normal',
  };
  const actual = memberKeyName(key, (node) => node.name);
  return actual === 'normal';
}
export const tests = [
  testQuotedKeyStripsQuotes,
  testNumericKeyStringifies,
  testOtherKeysDelegate,
];
