import {expandType  } from '../src-transpiler/expandType.js';
import {libraryTypes} from './libraryTypes.js';
import {registerTypedef, typedefs} from './registerTypedef.js';
import {validateType} from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// Every type accepts what the language produces for it.
function testValidValues() {
  const tag = (strings) => strings;
  return (
    fits(tag`a`, 'TemplateStringsArray') &&
    fits(/a/.exec('a'), 'RegExpExecArray') &&
    fits('a'.match(/a/g), 'RegExpMatchArray') &&
    fits(Symbol.iterator, 'PropertyKey') &&
    fits(Promise.resolve(1), 'PromiseLike<number>') &&
    fits({}, 'WeakKey') &&
    fits({}, 'ThisType<string>')
  );
}
// A plain array is no result of `exec`, and it has no `raw` strings.
function testWrongValues() {
  return (
    !fits(['a'], 'TemplateStringsArray') &&
    !fits(['a'], 'RegExpExecArray') &&
    !fits('a', 'RegExpMatchArray') &&
    !fits({}, 'PropertyKey') &&
    !fits({}, 'PromiseLike<number>') &&
    !fits(1, 'WeakKey') &&
    !fits(null, 'ThisType<string>')
  );
}
// Names that every object inherits are no types.
function testNoPrototype() {
  return libraryTypes.constructor === undefined;
}
// The own typedef of a project wins.
function testOwnTypedef() {
  registerTypedef('PropertyKey', 'boolean');
  const isOwn = fits(true, 'PropertyKey') && !fits('a', 'PropertyKey');
  delete typedefs.PropertyKey;
  return isOwn;
}
export const tests = [
  testValidValues,
  testWrongValues,
  testNoPrototype,
  testOwnTypedef,
];
