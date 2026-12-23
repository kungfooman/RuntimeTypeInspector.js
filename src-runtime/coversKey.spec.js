import {coversKey} from './coversKey.js';
const anyNumber = {
  atomType: 'number',
};
// Single keys count by kind and spelling, so `0` and `'0'` stay apart.
function testSingleKeys() {
  const keys = [0, 'a'];
  return coversKey(keys, 0) && coversKey(keys, 'a') && !coversKey(keys, '0');
}
// A whole kind takes every key of that kind and none of the other.
function testWholeKind() {
  const keys = [anyNumber];
  return coversKey(keys, 7) && !coversKey(keys, 'a');
}
// Any number is more than the number 0, so only the kind itself covers it.
function testKindIsNotCoveredByNames() {
  const same = {
    ...anyNumber,
  };
  return coversKey([anyNumber], same) && !coversKey([0, 'number'], anyNumber);
}
export const tests = [
  testSingleKeys,
  testWholeKind,
  testKindIsNotCoveredByNames,
];
