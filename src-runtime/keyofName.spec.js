import {expandType  } from '../src-transpiler/expandType.js';
import {keyofName   } from './keyofName.js';
import {validateType} from './validateType.js';
/**
 * @param {*} value - The value to check.
 * @returns {boolean} Whether it is a key of the sample type.
 */
function isKey(value) {
  const type = expandType("keyof {'a-b': number, 0: boolean}");
  return validateType(value, type, 'test', 'key', true, () => undefined, 0);
}
// Numbers name numeric keys, numeric text names none, and text that merely
// looks like a number to JavaScript stays an ordinary name.
function testNames() {
  const number = keyofName(0);
  const text = keyofName('0');
  const word = keyofName('NaN');
  return number === '0' && text === undefined && word === 'NaN';
}
// End to end: the kind of a key matters, not only its spelling.
function testKeyKinds() {
  const admitted = isKey('a-b') && isKey(0);
  const rejected = isKey('0') || isKey(1) || isKey('z') || isKey(null);
  return admitted && !rejected;
}
export const tests = [
  testNames,
  testKeyKinds,
];
