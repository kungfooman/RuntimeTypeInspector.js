import {parse        } from '@babel/parser';
import {Stringifier  } from './Stringifier.js';
import {parserOptions} from './parserOptions.js';
/**
 * @param {string} code - The code.
 * @returns {string} The printed code, with every run of whitespace as one space.
 */
function print(code) {
  const stringifier = new Stringifier();
  stringifier.forceCurly = false;
  return stringifier.toSource(parse(code, parserOptions)).replace(/\s+/g, ' ').trim();
}
// Without braces the branch starts with a word, which must not join `else`.
function testElseWithoutBraces() {
  return print('if (a) b(); else c();').includes('else c()');
}
// `--a` would be a decrement, while `!!a` needs no space.
function testRepeatedSigns() {
  const signs = print('x = - -a + + +b;');
  return signs === 'x = - -a + + +b;' && print('x = !!a;') === 'x = !!a;';
}
// `[a, ]` has one element, `[a, , ]` has two.
function testTrailingHole() {
  return print('[a, , ] = b;').replace(/\s/g, '') === '[a,,]=b;';
}
// The star belongs to the name, `*static a` is a syntax error.
function testGeneratorModifiers() {
  const output = print('class A { static async *a() {} static *b() {} }').replace(/\* /g, '*');
  return output.includes('static async *a()') && output.includes('static *b()');
}
export const tests = [
  testElseWithoutBraces,
  testRepeatedSigns,
  testTrailingHole,
  testGeneratorModifiers,
];
