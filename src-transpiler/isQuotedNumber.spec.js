import {expandType       } from './expandType.js';
import {expandTypeBabelTS} from './expandTypeBabelTS.js';
import {expandTypeDepFree} from './expandTypeDepFree.js';
import {isQuotedNumber   } from './isQuotedNumber.js';
// Quotes matter only around text that a plain number would also produce.
function testKeySources() {
  const quoted = ["'0'", '"1.5"', "'\\x30'"].every(isQuotedNumber);
  const others = [0, '0', '1.5', "'01'", "''", "'NaN'", "'a'", 'a', undefined].some(isQuotedNumber);
  return quoted && !others;
}
// All three type parsers must note the same keys, since any of them may feed
// the runtime.
function testParsersAgree() {
  return [expandType, expandTypeBabelTS, expandTypeDepFree].every((expand) => {
    const {quotedKeys} = expand("{0: string, '1': string, a: string}");
    const plain = expand('{0: string, a: string}');
    return quotedKeys.length === 1 && quotedKeys[0] === '1' && !('quotedKeys' in plain);
  });
}
export const tests = [
  testKeySources,
  testParsersAgree,
];
