import {expandType       } from '../src-transpiler/expandType.js';
import {deepEqualType    } from './deepEqualType.js';
import {classes          } from './registerClass.js';
import {registerTypedef  } from './registerTypedef.js';
import {unwrapKeyedType  } from './unwrapKeyedType.js';
import {evaluateCondition} from './evaluateCondition.js';
import {validators       } from './validators.js';
const silent = () => undefined;
/**
 * @param {string} source - The type source.
 * @param {string|undefined} expected - Source of the type it stands for.
 * @returns {boolean} Whether one step leads exactly there.
 */
function leadsTo(source, expected) {
  const unwrapped = unwrapKeyedType(expandType(source), silent);
  if (expected === undefined) {
    return unwrapped === undefined;
  }
  return deepEqualType(unwrapped, expandType(expected));
}
// Making properties optional, required or readonly keeps every key, so these
// utilities stand for their argument. Pick and Omit change the keys and must
// stay, or a removed key would count again.
function testKeyPreservingUtilities() {
  const names = ['Partial', 'Required', 'Readonly', 'NoInfer'];
  const transparent = names.every((name) => leadsTo(`${name}<{a: string}>`, '{a: string}'));
  const picked = leadsTo("Pick<{a: string}, 'a'>", undefined);
  const omitted = leadsTo("Omit<{a: string}, 'a'>", undefined);
  return transparent && picked && omitted;
}
// Names and generic references stand for their definition.
function testNamesAndGenerics() {
  registerTypedef('UnwrapNamed', expandType('{a: string}'));
  registerTypedef('UnwrapBox', expandType('{content: Value}'), ['Value']);
  const named = leadsTo('UnwrapNamed', '{a: string}');
  const generic = leadsTo('UnwrapBox<number>', '{content: number}');
  return named && generic && leadsTo('UnwrapUnknown', undefined);
}
// A registered class wins over a typedef of the same name, because only the
// class knows its inherited members.
function testClassesWin() {
  registerTypedef('UnwrapClass', expandType('{a: string}'));
  classes.UnwrapBase = class {
    go() {}
  };
  classes.UnwrapClass = class extends classes.UnwrapBase {};
  try {
    return leadsTo('UnwrapClass', '{go: Function, a: string}');
  } finally {
    delete classes.UnwrapClass;
    delete classes.UnwrapBase;
  }
}
// Indexed access stands for the property type, unions included.
function testIndexedAccess() {
  return leadsTo("{a: {b: string} | {c: string}}['a']", '{b: string} | {c: string}');
}
// A decided condition stands for its branch, an undecidable one for nothing:
// picking a side would admit keys that may not exist.
function testConditions() {
  const {
    evaluateCondition: before,
  } = validators;
  validators.evaluateCondition = evaluateCondition;
  try {
    const yes = leadsTo("'a' extends string ? {a: string} : {b: string}", '{a: string}');
    const no = leadsTo('1 extends string ? {a: string} : {b: string}', '{b: string}');
    validators.evaluateCondition = silent;
    const open = leadsTo("'a' extends string ? {a: string} : {b: string}", undefined);
    return yes && no && open;
  } finally {
    validators.evaluateCondition = before;
  }
}
// Structures and unknown names have nothing to unwrap, a missing type neither.
function testNothingToUnwrap() {
  const missing = unwrapKeyedType(undefined, silent);
  return missing === undefined && leadsTo('{a: string}', undefined) && leadsTo('1', undefined);
}
export const tests = [
  testNothingToUnwrap,
  testKeyPreservingUtilities,
  testNamesAndGenerics,
  testClassesWin,
  testIndexedAccess,
  testConditions,
];
