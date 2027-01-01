import {expandType        } from '../src-transpiler/expandType.js';
import {distributedMembers} from './distributedMembers.js';
import {registerTypedef, typedefs} from './registerTypedef.js';
import {validateType} from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// Unions of unions are taken apart down to the names of their members.
function testNames() {
  registerTypedef('PartA', expandType('{kind: 1}'));
  registerTypedef('PartB', expandType('{kind: 2}'));
  registerTypedef('PartC', expandType('{kind: 3}'));
  registerTypedef('PartAB', expandType('PartA | PartB'));
  registerTypedef('PartABC', expandType('PartAB | PartC'));
  const members = distributedMembers('PartABC', silent);
  const single = distributedMembers('PartA', silent);
  ['PartA', 'PartB', 'PartC', 'PartAB', 'PartABC'].forEach((name) => delete typedefs[name]);
  return members.join() === 'PartA,PartB,PartC' && single.join() === 'PartA';
}
// A long chain of names inside of a kept member must not change the result.
function testDeepMember() {
  const names = Array.from('abcdefghijklmn', (letter) => `Deep_${letter}`);
  names.forEach((name, index) => {
    const next = names[index + 1];
    registerTypedef(name, expandType(next ? `{kind: 1} & ${next}` : '{kind: 1, last: string}'));
  });
  registerTypedef('DeepOther', expandType('{kind: 2}'));
  registerTypedef('DeepUnion', expandType('Deep_a | DeepOther'));
  const kind = 1;
  const last = 'a';
  const good = {kind, last};
  const isExcluded = fits(good, 'Exclude<DeepUnion, DeepOther>');
  const isExtracted = fits(good, 'Extract<DeepUnion, {kind: 1}>');
  const other = Object.assign({}, good);
  other.last = 1;
  const isStrict = !fits(other, 'Exclude<DeepUnion, DeepOther>');
  [...names, 'DeepOther', 'DeepUnion'].forEach((name) => delete typedefs[name]);
  return isExcluded && isExtracted && isStrict;
}
// The members can also come from a type that has to be resolved first.
function testResolved() {
  const members = distributedMembers(expandType('keyof {a: 1, b: 2}'), silent);
  return members.length === 2;
}
// A union that contains itself ends.
function testSelf() {
  registerTypedef('PartSelf', expandType('1 | PartSelf'));
  const members = distributedMembers('PartSelf', silent);
  delete typedefs.PartSelf;
  return members.includes(1);
}
export const tests = [
  testResolved,
  testSelf,
  testNames,
  testDeepMember,
];
