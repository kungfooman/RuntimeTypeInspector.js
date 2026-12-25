import {expandType      } from '../src-transpiler/expandType.js';
import {matchesTemplate } from './matchesTemplate.js';
import {templatePatterns} from './templatePatterns.js';
import './resolveTemplateLiteralCandidates.js';
import './validateType.js';
/**
 * @param {string} source - A template literal type with one pattern.
 * @param {string[]} right - Texts that match.
 * @param {string[]} wrong - Texts that do not.
 * @returns {boolean} Whether exactly the right ones match.
 */
function matches(source, right, wrong) {
  const [pattern] = templatePatterns(expandType(source));
  return right.every((text) => matchesTemplate(pattern, text)) &&
    !wrong.some((text) => matchesTemplate(pattern, text));
}
// The text around the open part has to be there, and both ends may not share
// the same characters.
function testFrame() {
  const plain = matches('`ab`', ['ab'], ['a', 'abc']);
  const framed = matches('`ab${string}ba`', ['abba', 'abxba'], ['aba', 'abb', 'xabba']); // eslint-disable-line no-template-curly-in-string
  return plain && framed;
}
// A part ends at the first separator, so the rest has to fit the next part.
function testSeparators() {
  const numbers = matches('`${string}-${number}`', ['a-1', '-1'], ['a-b-1', 'a1', 'a-']); // eslint-disable-line no-template-curly-in-string
  return numbers && matches('`${string}-${string}`', ['a-b', '-'], ['ab']); // eslint-disable-line no-template-curly-in-string
}
// Without a separator a part takes one character, and only the last one may
// be empty.
function testAdjacentParts() {
  const digits = matches('`${number}${number}`', ['12', '123'], ['1', 'a1', '']); // eslint-disable-line no-template-curly-in-string
  return digits && matches('`${string}${number}`', ['a1', '11'], ['1', 'ab1']); // eslint-disable-line no-template-curly-in-string
}
// Only `string` parts make up `string` itself, which the empty text is too.
function testNothingButText() {
  const texts = matches('`${string}${string}`', ['', 'a', 'ab'], []); // eslint-disable-line no-template-curly-in-string
  return texts && matches('`${string}${string}-`', ['a-'], ['', '-']); // eslint-disable-line no-template-curly-in-string
}
export const tests = [
  testFrame,
  testSeparators,
  testAdjacentParts,
  testNothingButText,
];
