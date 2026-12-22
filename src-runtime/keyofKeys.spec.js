import {expandType     } from '../src-transpiler/expandType.js';
import {deepEqualType  } from './deepEqualType.js';
import {keyofKeys      } from './keyofKeys.js';
import {registerTypedef} from './registerTypedef.js';
const silent = () => undefined;
/**
 * @param {string} source - The type source.
 * @param {*[]|undefined} expected - The expected keys.
 * @returns {boolean} Whether exactly these keys are admitted.
 */
function admits(source, expected) {
  const keys = keyofKeys(expandType(source), silent);
  return deepEqualType(keys, expected);
}
// A value of a union may be any member, so only shared keys are safe, and
// nesting unions or wrapping them must not turn that into all keys.
function testUnionsShareKeys() {
  const union = '{0: string, a: string} | {0: string, b: string}';
  const wrappers = ['Partial', 'Required', 'Readonly', 'NoInfer'];
  const wrapped = wrappers.every((name) => admits(`${name}<${union}>`, [0]));
  const nested = admits(`(${union}) | {0: string, c: string}`, [0]);
  const omitted = admits(`Omit<${union}, 0>`, []);
  const partlyShared = admits('{a: string, b: string} | {a: string, b: string} | {a: string}', ['a']);
  return wrapped && nested && omitted && partlyShared;
}
// An intersection satisfies all members at once, so every key exists, also
// when one member is itself a union.
function testIntersectionsAddKeys() {
  const plain = admits('{a: string} & {b: string}', ['a', 'b']);
  const mixed = admits('({a: string, b: string} | {a: string}) & {c: string}', ['a', 'c']);
  return plain && mixed;
}
// Names resolve at runtime, and one unknown part makes the whole answer
// unknown: guessing from the rest would admit or reject wrong keys.
function testNamesAndUnknowns() {
  registerTypedef('KeyofKeysUnion', expandType('{a: string, b: string} | {a: string}'));
  const named = admits('Partial<KeyofKeysUnion>', ['a']);
  const unknown = ['{a: string} | Nope', '{a: string} & Nope', 'Partial<Nope>'];
  return named && unknown.every((source) => admits(source, undefined));
}
// A type that contains itself must end instead of overflowing the stack.
function testCircularType() {
  registerTypedef('KeyofKeysLoop', expandType('Partial<KeyofKeysLoop>'));
  return admits('KeyofKeysLoop', undefined);
}
export const tests = [
  testUnionsShareKeys,
  testIntersectionsAddKeys,
  testNamesAndUnknowns,
  testCircularType,
];
