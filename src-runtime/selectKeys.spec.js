import {expandType   } from '../src-transpiler/expandType.js';
import {deepEqualType} from './deepEqualType.js';
import {selectKeys   } from './selectKeys.js';
import './resolveTemplateLiteralCandidates.js';
import './validateType.js';
const silent = () => undefined;
/**
 * @param {string} source - An object type.
 * @returns {*} The type, with an empty list of properties when it names none.
 */
function objectType(source) {
  const type = expandType(source);
  return {
    ...type,
    properties: type.properties ?? {},
  };
}
/**
 * @param {string} object - The object type.
 * @param {string} utility - `Pick` or `Omit`.
 * @param {string} keys - The listed keys.
 * @param {string|undefined} expected - The object type that is left.
 * @returns {boolean} Whether it is.
 */
function leaves(object, utility, keys, expected) {
  const shape = selectKeys(expandType(object), utility, expandType(keys), silent);
  return deepEqualType(shape, expected && objectType(expected));
}
// Both utilities split the keys of a closed type, also by a whole kind.
function testClosedType() {
  const source = '{a: 1, ab: 2, b: 3, 0: 4}';
  const picked = leaves(source, 'Pick', "'a' | 0", '{a: 1, 0: 4}');
  const named = leaves(source, 'Omit', "'a' | 0", '{ab: 2, b: 3}');
  const kind = leaves(source, 'Omit', 'string', '{0: 4}');
  const template = leaves(source, 'Omit', '`a${string}`', '{b: 3, 0: 4}'); // eslint-disable-line no-template-curly-in-string
  return picked && named && kind && template;
}
// A signature gives picked names their type. Omitting a name from it changes
// nothing, since `Exclude<string, 'a'>` is still `string`.
function testOpenType() {
  const source = '{[name: string]: 1, a: 1}';
  const picked = leaves(source, 'Pick', "'a' | 'z'", '{a: 1, z: 1}');
  const omitted = leaves(source, 'Omit', "'a'", '{[key: string]: 1, [key: number]: 1}');
  const numbers = leaves(source, 'Omit', 'string', '{[key: number]: 1}');
  return picked && omitted && numbers;
}
// Without knowing the listed keys nothing can be said about the rest.
function testUnknownKeys() {
  const source = '{a: 1}';
  return leaves(source, 'Pick', 'SelectKeysNowhere', undefined) &&
    leaves(source, 'Omit', 'SelectKeysNowhere', undefined);
}
export const tests = [
  testClosedType,
  testOpenType,
  testUnknownKeys,
];
