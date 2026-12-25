import {expandType      } from '../src-transpiler/expandType.js';
import {fitsTemplatePart} from './fitsTemplatePart.js';
import './validateType.js';
/**
 * @param {string} source - The type of the part.
 * @param {string[]} right - Texts that fit.
 * @param {string[]} wrong - Texts that do not.
 * @returns {boolean} Whether exactly the right ones fit.
 */
function fits(source, right, wrong) {
  const type = expandType(source);
  return right.every((text) => fitsTemplatePart(text, type)) &&
    !wrong.some((text) => fitsTemplatePart(text, type));
}
// Any text is a `string`, the empty one included.
function testText() {
  return fits('string', ['', 'a'], []) && fits('any', ['', 'a'], []);
}
// Numbers may be written in every way JavaScript reads as a finite number.
function testNumbers() {
  return fits('number', ['1', '-1.5', '0x1', '1e3'], ['', 'a', '1a', 'Infinity']);
}
// A bigint is a whole number without the `n` it has in source code.
function testBigints() {
  return fits('bigint', ['0', '-12', '0xF', '0b1', '0o7'], ['', '1.5', '01', '1n', 'a']);
}
// Every other part is a type of its own, and the text has to satisfy it.
function testOtherTypes() {
  return fits('Uppercase<string>', ['AB'], ['Ab']);
}
export const tests = [
  testText,
  testNumbers,
  testBigints,
  testOtherTypes,
];
