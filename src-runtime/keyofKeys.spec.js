import {getTypeKeys     } from './getTypeKeys.js';
import {expandType      } from '../src-transpiler/expandType.js';
import {deepEqualType   } from './deepEqualType.js';
import {keyofKeys       } from './keyofKeys.js';
import {registerTypedef } from './registerTypedef.js';
import {registerVariable} from './registerVariable.js';
import './validateType.js';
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
// The type of a property has the keys of that property, and selecting several
// properties gives a union again, so only shared keys remain.
function testIndexedAccess() {
  registerTypedef(
    'KeyofKeysHolder',
    expandType('{pair: {a: string, b: string} | {a: string}, one: {a: string, c: string}}'),
  );
  const single = admits("KeyofKeysHolder['pair']", ['a']);
  const several = admits("KeyofKeysHolder['pair' | 'one']", ['a']);
  const nested = admits("Partial<KeyofKeysHolder['one']>", ['a', 'c']);
  return single && several && nested;
}
// NonNullable removes the nullish members first, the rest is a normal union.
function testNonNullable() {
  const union = '{a: string, b: string} | {a: string}';
  const plain = admits(`NonNullable<(${union}) | null>`, ['a']);
  const single = admits('NonNullable<{a: string, b: string} | undefined>', ['a', 'b']);
  const twice = admits('NonNullable<NonNullable<{a: string} | null> | undefined>', ['a']);
  return plain && single && twice;
}
// A registered variable stores every key as text, so how a numeric key was
// written is lost and rejecting either kind would report valid code.
function testVariableKeys() {
  registerVariable('keyofKeysTable', {
    0: 'zero',
    a: 'text',
  });
  const direct = admits('typeof keyofKeysTable', ['0', 0, 'a']);
  const wrapped = admits('Partial<typeof keyofKeysTable>', ['0', 0, 'a']);
  return direct && wrapped && admits('typeof keyofKeysMissing', undefined);
}
// Keys of a key-changing utility come from what it keeps, by kind.
function testPickAndOmit() {
  const shape = "{0: string, '1': string, a: string}";
  const picked = admits(`Pick<${shape}, 0 | 'a'>`, [0, 'a']);
  const omitted = admits(`Omit<${shape}, 0>`, ['1', 'a']);
  const extracted = admits(`Pick<${shape}, Extract<keyof ${shape}, number>>`, [0]);
  const texts = admits(`Pick<${shape}, Extract<keyof ${shape}, string>>`, ['1', 'a']);
  const unknown = admits(`Omit<${shape}, KeyofKeysNowhere>`, undefined);
  return picked && omitted && extracted && texts && unknown;
}
// A type that contains itself must end instead of overflowing the stack.
function testCircularType() {
  registerTypedef('KeyofKeysLoop', expandType('Partial<KeyofKeysLoop>'));
  registerTypedef('KeyofKeysSelf', expandType("KeyofKeysSelf['a']"));
  let warnings = 0;
  keyofKeys('KeyofKeysLoop', () => warnings++);
  const isSilent = warnings === 0;
  return !isSilent && admits('KeyofKeysLoop', undefined) && admits('KeyofKeysSelf', undefined);
}
// Branding an object with a primitive adds methods of that primitive, never
// properties of the object, and must not make the keys unknown.
function testPrimitiveBrands() {
  const primitives = ['string', 'number', 'boolean', 'bigint', 'symbol'];
  return primitives.every((name) => admits(`{a: string} & ${name}`, ['a']));
}
// A union with a member of unknown keys guarantees nothing, wherever the
// member stands.
function testUnknownMember() {
  const first = admits('KeyofKeysNowhere | {a: string}', undefined);
  const last = admits('{a: string} | KeyofKeysNowhere', undefined);
  const record = admits("Record<'a' | KeyofKeysNowhere, 1>", undefined);
  return first && last && record;
}
// Readers of single names, like the key list of Pick, get the shared keys of a
// union too, and the named ones of an open object.
function testNamesForOtherReaders() {
  const union = getTypeKeys(expandType('keyof ({a: 1, b: 1} | {a: 1, c: 1})'), silent);
  const open = getTypeKeys(expandType('keyof {[name: string]: 1, a: 1}'), silent);
  return deepEqualType(union, ['a']) && deepEqualType(open, ['a']);
}
// Key lists hide behind names and Exclude, alone or next to other keys, and
// every spelling has to end up at the same single names.
function testNamedKeyLists() {
  registerTypedef('KeyofKeysNames', expandType("'a' | 'b'"));
  const shape = '{a: 1, b: 1, c: 1, 0: 1}';
  const named = admits(`Omit<${shape}, KeyofKeysNames>`, [0, 'c']);
  const mixed = admits(`Omit<${shape}, KeyofKeysNames | 'c'>`, [0]);
  const excluded = admits(`Omit<${shape}, Exclude<keyof ${shape}, 'a'>>`, ['a']);
  const kind = admits(`Omit<${shape}, Exclude<keyof ${shape}, number>>`, [0]);
  return named && mixed && excluded && kind;
}
export const tests = [
  testNamedKeyLists,
  testNamesForOtherReaders,
  testPrimitiveBrands,
  testUnknownMember,
  testUnionsShareKeys,
  testIntersectionsAddKeys,
  testNamesAndUnknowns,
  testIndexedAccess,
  testNonNullable,
  testVariableKeys,
  testPickAndOmit,
  testCircularType,
];
