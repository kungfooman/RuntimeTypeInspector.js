import {expandType} from '../src-transpiler/expandType.js';
import {listKeys  } from './listKeys.js';
// The members every array has are keys, its constructor is none to `keyof`.
function testArrayMembers() {
  const keys = listKeys(expandType('number[]'));
  return keys.includes('length') && keys.includes('push') && !keys.includes('constructor');
}
// Positions of a tuple are known, labelled and optional ones too, while a rest
// element stands for no position in particular.
function testTuplePositions() {
  const plain = listKeys(expandType('[string, number?]'));
  const labelled = listKeys(expandType('[first: string, ...more: number[]]'));
  const rest = listKeys(expandType('[string, ...number[]]'));
  const isExact = [labelled, rest].every((keys) => keys.includes('0') && !keys.includes('1'));
  return plain.includes('1') && !plain.includes('2') && isExact;
}
// A readonly array has the reading members and none that change it.
function testReadonlyArray() {
  const keys = listKeys(expandType('ReadonlyArray<number>'));
  const mutators = [
    'copyWithin',
    'fill',
    'pop',
    'push',
    'reverse',
    'shift',
    'sort',
    'splice',
    'unshift',
  ];
  return keys.includes('map') && !mutators.some((name) => keys.includes(name));
}
export const tests = [
  testReadonlyArray,
  testArrayMembers,
  testTuplePositions,
];
