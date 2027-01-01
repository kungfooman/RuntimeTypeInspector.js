import {expandType     } from '../src-transpiler/expandType.js';
import {checkNamedType } from './checkNamedType.js';
import {options        } from './options.js';
import {registerTypedef} from './registerTypedef.js';
import {validateType   } from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
/**
 * Registers the types again for each test, because other specs clear them.
 */
function registerTypes() {
  registerTypedef('CheckedItem', expandType('{value: number, next: CheckedItem | null}'));
  registerTypedef('CheckedTree', expandType('{value: T, children: CheckedTree<T>[]}'), ['T']);
}
/**
 * @param {number} size - How many items.
 * @param {*} last - The value of the last item.
 * @returns {*} A linked list.
 */
function listOf(size, last) {
  let next = null;
  for (let index = 0; index < size; index++) {
    const value = index ? index : last;
    next = {value, next};
  }
  return next;
}
// A recursive type accepts valid data and still finds a mistake inside of it.
function testLinkedList() {
  registerTypes();
  return fits(listOf(8, 1), 'CheckedItem') && !fits(listOf(8, 'x'), 'CheckedItem');
}
// A chain of names is no recursion at all.
function testAliases() {
  const a = 1;
  registerTypedef('CheckedAlias0', expandType('{a: number}'));
  for (let index = 1; index < 12; index++) {
    registerTypedef(`CheckedAlias${index}`, `CheckedAlias${index - 1}`);
  }
  return fits({a}, 'CheckedAlias11') && !fits([], 'CheckedAlias11');
}
// An object that contains itself must neither loop nor fail.
function testCycle() {
  registerTypes();
  const good = listOf(1, 1);
  good.next = good;
  const bad = listOf(2, 'x');
  bad.next.next = bad;
  return fits(good, 'CheckedItem') && !fits(bad, 'CheckedItem');
}
// Generic types are remembered together with their arguments.
function testGenericCycle() {
  registerTypes();
  const value = 1;
  const children = [];
  const tree = {value, children};
  children.push(tree);
  return fits(tree, 'CheckedTree<number>') && !fits(tree, 'CheckedTree<string>');
}
// `inner` only passes as long as `outer` does, so it is checked again after
// `outer` failed.
function testFailureForgets() {
  const outer = {};
  const inner = {};
  let checks = 0;
  const checkInner = () => checkNamedType(inner, 'A', () => {
    checks++;
    return true;
  });
  checkNamedType({}, 'Root', () => {
    checkNamedType(outer, 'A', () => checkInner() && false);
    checkInner();
    return checkInner();
  });
  return checks === 2;
}
// Beyond the limit nothing is known, so nothing is reported.
function testDepthLimit() {
  registerTypes();
  const {depthLimit} = options;
  options.depthLimit = 16;
  try {
    return fits(listOf(20, 'x'), 'CheckedItem') && !fits(listOf(1, 'x'), 'CheckedItem');
  } finally {
    options.depthLimit = depthLimit;
  }
}
// Arguments with a class in them have no name of their own, so nothing is
// remembered: both types are checked.
function testArgumentWithClass() {
  registerTypedef('CheckedBox', expandType('{value: T}'), ['T']);
  const typeOf = (ref) => ({
    type: 'reference',
    name: 'CheckedBox',
    args: [{
      type: 'reference',
      name: ref.name,
      ref,
    }],
  });
  registerTypedef('CheckedBoth', {
    type: 'tuple',
    elements: [typeOf(Map), typeOf(Set)],
  });
  const value = new Map();
  const box = {value};
  return !fits([box, box], 'CheckedBoth');
}
// Two types that lead to each other end as well.
function testTwoNames() {
  registerTypedef('CheckedA', expandType('{other: CheckedB}'));
  registerTypedef('CheckedB', expandType('{other: CheckedA}'));
  const loop = {};
  loop.other = loop;
  let checks = 0;
  const check = (name) => checkNamedType(loop, name, () => {
    checks++;
    return check(name === 'A' ? 'B' : 'A');
  });
  return fits(loop, 'CheckedA') && check('A') && checks === 2;
}
export const tests = [
  testArgumentWithClass,
  testTwoNames,
  testLinkedList,
  testAliases,
  testCycle,
  testGenericCycle,
  testFailureForgets,
  testDepthLimit,
];
