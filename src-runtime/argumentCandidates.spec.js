import {expandType              } from '../src-transpiler/expandType.js';
import {argumentCandidates      } from './argumentCandidates.js';
import {inspectOverloads        } from './inspectOverloads.js';
import {inspectTypeWithTemplates} from './inspectTypeWithTemplates.js';
import {options                 } from './options.js';
import {widenLiteral            } from './widenLiteral.js';
/**
 * @param {Function} call - Makes one or more checks.
 * @returns {number} How many of them were reported.
 */
function countReports(call) {
  const {count} = options;
  call();
  const reports = options.count - count;
  options.count = count;
  return reports;
}
/**
 * Checks a call of `function pick(list, item)` with `{T[]} list` and `{T} item`.
 * @param {*} list - The first argument.
 * @param {*} item - The second argument.
 * @returns {number} How many arguments were reported.
 */
const pick = (list, item) => countReports(() => {
  const templates = {
    T: 'any',
  };
  inspectTypeWithTemplates(list, expandType('T[]'), 'pickItem', 'list', templates);
  inspectTypeWithTemplates(item, 'T', 'pickItem', 'item', templates);
});
// A type that is widened already must stay, `number` is not a text literal.
function testWiden() {
  return ['number', 'boolean', 'string'].every((base) => widenLiteral(base) === base);
}
// `tsc` infers `number` from three numbers just like from two.
function testThreeElements() {
  return (
    pick([1, 2, 3], 4) === 0 &&
    pick([1, 2, 3], 'a') === 1 &&
    pick([1, 2], 'a') === 1 &&
    pick(['a', 'b', 'c'], 1) === 1 &&
    pick([true, false, true], false) === 0
  );
}
// A mixed list fits its own type, so its first element decides nothing.
function testMixed() {
  const objects = [{}, 'a'];
  return (
    pick([1, 'a'], 'b') === 0 &&
    pick([undefined, 1], undefined) === 0 &&
    pick(objects, 1) === 0 &&
    argumentCandidates([1, 'a'], expandType('T[]')).length === 0 &&
    argumentCandidates([1, 2], expandType('T[]')).length === 2
  );
}
// Overloads infer in the same way.
function testOverloads() {
  const templates = {
    T: 'any',
  };
  const tuple = expandType('[list: T[]]');
  const signatures = [{tuple, templates}];
  const lists = [[0, 17, 28], [0, 'a'], [undefined, 1]];
  return lists.every((list) => (
    countReports(() => inspectOverloads([list], signatures, 'someItem', 'arguments')) === 0
  ));
}
// A value that no base type accepts still tells what was passed.
function testInfinity() {
  return argumentCandidates(Infinity, 'T').length === 1 && argumentCandidates(null, 'T').length === 0;
}
export const tests = [
  testInfinity,
  testWiden,
  testThreeElements,
  testMixed,
  testOverloads,
];
