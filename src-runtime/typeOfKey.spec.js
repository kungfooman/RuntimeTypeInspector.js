import {expandType} from '../src-transpiler/expandType.js';
import {recordKeys} from './recordKeys.js';
import {typeOfKey } from './typeOfKey.js';
import './resolveTemplateLiteralCandidates.js';
const silent = () => undefined;
/**
 * @param {string} object - The object type.
 * @param {string} key - The type of one key or kind of keys.
 * @returns {*} The type behind it.
 */
function read(object, key) {
  const [first] = recordKeys(expandType(key), silent);
  return typeOfKey(expandType(object), first);
}
// A property wins over a signature, which has the type of all other keys.
function testSingleKeys() {
  const open = '{a: 1, [name: string]: number}';
  const isMissing = read('{a: 1}', "'toString'") === undefined;
  return read(open, "'a'") === 1 && read(open, "'b'") === 'number' && isMissing;
}
// A kind of keys reads the signature that covers all of its members, never a
// property and never a narrower signature.
function testKinds() {
  const numbers = '{a: 1, [index: number]: boolean}';
  const data = '{[key: `data-${string}`]: boolean}'; // eslint-disable-line no-template-curly-in-string
  const isNumber = read(numbers, 'number') === 'boolean' && read(numbers, 'string') === undefined;
  const isData = read(data, '`data-${string}`') === 'boolean' && read(data, 'string') === undefined; // eslint-disable-line no-template-curly-in-string
  return isNumber && isData;
}
export const tests = [
  testSingleKeys,
  testKinds,
];
