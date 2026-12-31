import {expandType} from '../src-transpiler/expandType.js';
import {registerTypedef, typedefs} from './registerTypedef.js';
import {restVariants} from './restVariants.js';
import {validateType} from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// Arrays and tuples written in place need no further step.
function testNothingToDo() {
  const lists = ['[1, ...string[]]', '[1, ...[2, 3]]', '[1, 2]'];
  return lists.every((type) => restVariants(expandType(type).elements, silent) === undefined);
}
// `(...args: [string, number] | [number])` accepts either list of arguments.
function testUnion() {
  const type = '[true, ...([string, number] | [number])]';
  return (
    fits([true, 'a', 1], type) &&
    fits([true, 1], type) &&
    !fits([true, 'a'], type) &&
    !fits([true], type)
  );
}
// A named type means the same as the type written in place.
function testNames() {
  registerTypedef('RestList', expandType('number[]'));
  registerTypedef('RestPair', expandType('[string, number]'));
  const isSame = (
    fits([1, 2, 3], '[...RestList]') &&
    !fits([1, 'a'], '[...RestList]') &&
    fits([true, 'a', 1], '[boolean, ...rest: RestPair]') &&
    !fits([true, 1], '[boolean, ...rest: RestPair]')
  );
  delete typedefs.RestList;
  delete typedefs.RestPair;
  return isSame;
}
export const tests = [
  testNothingToDo,
  testUnion,
  testNames,
];
