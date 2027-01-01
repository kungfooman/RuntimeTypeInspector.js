import {expandType       } from '../src-transpiler/expandType.js';
import {deepEqualType    } from './deepEqualType.js';
import {nonNullishMembers} from './nonNullishMembers.js';
import {registerTypedef  } from './registerTypedef.js';
const silent = () => undefined;
/**
 * @param {string} source - The type source.
 * @returns {*[]} The members that are not nullish.
 */
function membersOf(source) {
  return nonNullishMembers(expandType(source), silent);
}
// Parentheses, names and properties can each hide a nullish member,
// and one that slips through would leave a type without keys behind.
function testHiddenNullishMembers() {
  registerTypedef('NonNullishMaybe', expandType('{a: string} | null'));
  const sources = [
    '({a: string} | null) | undefined',
    'NonNullishMaybe | undefined',
    "{held: NonNullishMaybe}['held']",
  ];
  const expected = [expandType('{a: string}')];
  return sources.every((source) => deepEqualType(membersOf(source), expected));
}
// All real members stay, a plain type is its own only member, and nothing
// remains of a type that is only nullish.
function testRemainingMembers() {
  const union = membersOf('{a: string} | {b: string}');
  const plain = membersOf('{a: string}');
  const empty = membersOf('null | undefined');
  return union.length === 2 && plain.length === 1 && empty.length === 0;
}
// A type that contains itself must end instead of overflowing the stack.
function testCircularType() {
  registerTypedef('NonNullishLoop', expandType('Partial<NonNullishLoop>'));
  return membersOf('NonNullishLoop').length === 0;
}
export const tests = [
  testHiddenNullishMembers,
  testRemainingMembers,
  testCircularType,
];
