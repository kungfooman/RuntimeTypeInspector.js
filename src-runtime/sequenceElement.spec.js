import {expandType} from '../src-transpiler/expandType.js';
import {registerTypedef, typedefs       } from './registerTypedef.js';
import {resolveSequence, sequenceElement} from './sequenceElement.js';
import {validateType} from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// Names and `ReadonlyArray` lead to the array, and objects are no sequence.
function testResolve() {
  registerTypedef('SequenceNames', expandType('string[]'));
  const named = resolveSequence('SequenceNames', silent);
  const isRead = fits('a', 'SequenceNames[number]') && !fits(1, 'SequenceNames[number]');
  delete typedefs.SequenceNames;
  const frozen = resolveSequence(expandType('ReadonlyArray<string>'), silent);
  const other = resolveSequence(expandType('{a: 1}'), silent);
  return isRead && [named, frozen].every((type) => type?.elementType === 'string') && !other;
}
// `T[number]` is the element of an array and any element of a tuple.
function testAnyIndex() {
  return (
    fits('a', 'string[][number]') &&
    !fits(1, 'string[][number]') &&
    fits(1, '[1, "a"][number]') &&
    fits('a', '[1, "a"][number]') &&
    !fits('b', '[1, "a"][number]') &&
    fits(true, '[1, ...boolean[]][number]')
  );
}
// A single position selects one element, and a position too far has no type.
function testPosition() {
  const pair = expandType('[1, "a"]');
  return (
    fits('a', '[1, "a"][1]') &&
    !fits(1, '[1, "a"][1]') &&
    fits(undefined, '[1, "a"?][1]') &&
    !fits(undefined, '[1, "a"][1]') &&
    sequenceElement(pair, 2) === undefined &&
    sequenceElement(pair, 'map') === undefined &&
    fits(true, '[1, ...boolean[]][5]')
  );
}
// The length is a number and not an element.
function testLength() {
  return fits(3, 'string[]["length"]') && !fits('a', 'string[]["length"]');
}
// Wrappers and generic types lead to the sequence inside of them.
function testWrapped() {
  registerTypedef('SequencePair', expandType('[T, string]'), ['T']);
  const isGeneric = fits(1, 'SequencePair<number>[0]') && !fits('a', 'SequencePair<number>[0]');
  delete typedefs.SequencePair;
  return isGeneric && ['Readonly', 'NonNullable', 'ReadonlyArray'].every((name) => {
    const list = name === 'ReadonlyArray' ? 'string' : 'string[]';
    return fits('a', `${name}<${list}>[number]`) && !fits(1, `${name}<${list}>[number]`);
  });
}
// A type that leads nowhere or back to itself is no sequence.
function testNoSequence() {
  registerTypedef('SequenceLoop', 'SequenceLoop');
  const types = ['SequenceLoop', 'constructor', 'Missing', 'Missing<1>', 'Map<1, 2>'];
  const found = types.filter((type) => resolveSequence(expandType(type), silent));
  delete typedefs.SequenceLoop;
  return !found.length;
}
// Positions in front of a rest element are exact, later ones are not.
function testMixedPositions() {
  const type = '[1, 2?, ...boolean[]]';
  return (
    !fits(true, `${type}[0]`) &&
    fits(undefined, `${type}[1]`) &&
    !fits(1, `${type}[1]`) &&
    fits(undefined, `${type}[number]`) &&
    !fits(undefined, '[1, 2][number]') &&
    fits('a', '[1, ...boolean[], "a"][1]') &&
    !fits(undefined, '[][number]')
  );
}
export const tests = [
  testWrapped,
  testNoSequence,
  testMixedPositions,
  testResolve,
  testAnyIndex,
  testPosition,
  testLength,
];
