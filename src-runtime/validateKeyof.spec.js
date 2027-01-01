import {validateType} from './validateType.js';
import {expandType  } from '../src-transpiler/expandType.js';
import {classes     } from './registerClass.js';
const silent = () => undefined;
function testKeyofGlobal() {
  // `keyof` over a platform constructor reflects instance keys: a real
  // method name passes, anything else fails.
  return validateType('getTime', expandType('keyof Date'), 'loc', 'key', true, silent, 0) === true &&
    validateType('nope', expandType('keyof Date'), 'loc', 'key', true, silent, 0) === false;
}
function testKeyofRegisteredClass() {
  // Registered classes resolve through the harvested chain, same as typedefs.
  class RtiKeyed {
    getA() {
      return 1;
    }
  }
  classes.RtiKeyed = RtiKeyed;
  try {
    return validateType('getA', expandType('keyof RtiKeyed'), 'loc', 'key', true, silent, 0) === true &&
      validateType('nope', expandType('keyof RtiKeyed'), 'loc', 'key', true, silent, 0) === false;
  } finally {
    delete classes.RtiKeyed;
  }
}
function testKeyofUnknownStaysClosed() {
  // Unresolvable names keep failing closed like before.
  return validateType('x', expandType('keyof Nope'), 'loc', 'key', true, silent, 0) === false;
}
function testKeyofUnionKeepsCommonKeys() {
  // `keyof (A | B)` is the keys common to every member: a shared key
  // passes while a key from only one side fails, like tsc computes it.
  const type = expandType('keyof ({a: string, shared: string} | {b: string, shared: string})');
  return validateType('shared', type, 'loc', 'key', true, silent, 0) === true &&
    validateType('a', type, 'loc', 'key', true, silent, 0) === false &&
    validateType('b', type, 'loc', 'key', true, silent, 0) === false;
}
function testKeyofUnionFailsClosedOnUnknownMember() {
  // A union with an unresolvable member resolves nothing: the whole
  // check fails closed instead of guessing from the known side.
  const type = expandType('keyof ({a: string} | Nope)');
  return validateType('a', type, 'loc', 'key', true, silent, 0) === false;
}
/**
 * @param {string} source - Type source after `keyof`.
 * @param {*[]} admitted - Values that are keys.
 * @param {*[]} rejected - Values that are no keys.
 * @returns {boolean} Whether every value gets the expected verdict.
 */
function hasKeys(source, admitted, rejected) {
  const type = expandType(`keyof (${source})`);
  const isKey = (value) => validateType(value, type, 'loc', 'key', true, silent, 0);
  return admitted.every(isKey) && !rejected.some(isKey);
}
function testKeyofKeepsKeyKind() {
  // A key written as a number is a number and a quoted one is text. The
  // spelling is the same property on a value, but `keyof` tells them apart.
  return hasKeys("{0: string, '1': string}", [0, '1'], ['0', 1]);
}
function testKeyofKindSurvivesUtilities() {
  // Utility types copy the shape, which must not lose how a key was written.
  const shape = "{0: string, '1': string, a: string}";
  const wrappers = ['Partial', 'Required', 'Readonly'].map((name) => `${name}<${shape}>`);
  wrappers.push(`Pick<${shape}, 0 | '1'>`, `Omit<${shape}, 'a'>`, `Partial<Readonly<${shape}>>`);
  wrappers.push(`NonNullable<Partial<${shape}>>`, `NonNullable<{0: string} & {'1': string}>`);
  return wrappers.every((source) => hasKeys(source, [0, '1'], ['0', 1]));
}
function testKeyofKindInCompositeTypes() {
  // Common keys of a union must match in kind, an intersection has the keys
  // of all members, also below a utility type.
  const union = hasKeys('{0: string, a: string} | {0: number, b: number}', [0], ['0', 'a']);
  const mixed = hasKeys("{0: string, a: string} | {'0': string, a: string}", ['a'], [0, '0']);
  const both = hasKeys("Partial<{0: string} & {'1': string}>", [0, '1'], ['0', 1]);
  return union && mixed && both;
}
function testKeyofKindInMappedTypes() {
  // A mapped type names its own keys, so their kind comes from the iteration.
  const mapped = "{[Key in 0 | '1']: string}";
  return hasKeys(mapped, [0, '1'], ['0', 1]);
}
// Lists and open objects admit whole kinds of keys. Neither the text of a
// number nor a value that is no key at all may slip in with them.
function testOpenKeys() {
  const silent = () => undefined;
  const check = (source, value) => (
    validateType(value, expandType(`keyof ${source}`), 'loc', 'key', true, silent, 0)
  );
  const array = check('string[]', 5) && check('string[]', 'length');
  const tuple = check('[string, number]', '1') && !check('[string, number]', '2');
  const record = check('Record<string, 1>', 'any') && !check('Record<string, 1>', 0);
  const mixed = check("Record<number | 'a', 1>", 'a') && !check("Record<number | 'a', 1>", 'b');
  const text = check('{[name: string]: 1}', 'any') && check('{[name: string]: 1}', 0);
  const numbers = check('{[index: number]: 1}', 0) && !check('{[index: number]: 1}', 'a');
  const wrong = check('string[]', '5') || check('Record<string, 1>', null);
  const readonly = check('ReadonlyArray<string>', 5) && !check('ReadonlyArray<string>', 'push');
  const isOpen = array && tuple && record && mixed && text && numbers && readonly;
  return isOpen && !wrong;
}
// Keys shared by a closed and an open type are the names of the closed one.
function testOpenAndClosedUnion() {
  const silent = () => undefined;
  const type = expandType('keyof ({a: 1, 0: 1} | Record<string, 1>)');
  const check = (value) => validateType(value, type, 'loc', 'key', true, silent, 0);
  return check('a') && !check('b') && !check(0);
}
export const tests = [
  testOpenKeys,
  testOpenAndClosedUnion,
  testKeyofGlobal,
  testKeyofRegisteredClass,
  testKeyofUnknownStaysClosed,
  testKeyofUnionKeepsCommonKeys,
  testKeyofUnionFailsClosedOnUnknownMember,
  testKeyofKeepsKeyKind,
  testKeyofKindSurvivesUtilities,
  testKeyofKindInCompositeTypes,
  testKeyofKindInMappedTypes,
];
