import {expandType  } from '../src-transpiler/expandType.js';
import {libraryTypes} from './libraryTypes.js';
import {classes, registerClass   } from './registerClass.js';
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
// Functions and symbols can be keys, and functions can be promises.
function testOtherKinds() {
  const thenable = Object.assign(() => 1, {
    then() {},
  });
  return (
    fits(() => 1, 'WeakKey') &&
    fits(Symbol.iterator, 'WeakKey') &&
    fits(thenable, 'PromiseLike<number>') &&
    !fits(null, 'WeakKey') &&
    !fits(null, 'TemplateStringsArray') &&
    !fits(undefined, 'ThisType<string>')
  );
}
// An own class wins as well.
function testOwnClass() {
  class WeakKey {}
  class PromiseLike {}
  registerClass(WeakKey);
  registerClass(PromiseLike);
  const isOwn = (
    fits(new WeakKey(), 'WeakKey') &&
    !fits({}, 'WeakKey') &&
    fits(new PromiseLike(), 'PromiseLike<number>') &&
    !fits(Promise.resolve(1), 'PromiseLike<number>')
  );
  delete classes.WeakKey;
  delete classes.PromiseLike;
  return isOwn;
}
export const tests = [
  testOtherKinds,
  testOwnClass,
  testValidValues,
  testWrongValues,
  testNoPrototype,
  testOwnTypedef,
];
