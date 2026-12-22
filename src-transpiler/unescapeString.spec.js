import {unescapeString} from './unescapeString.js';
// Control characters have letter escapes, every other escaped character
// stands for itself, which covers quotes and the backslash.
function testCharacterEscapes() {
  const control = unescapeString('a\\tb\\n');
  const quote = unescapeString("it\\'s");
  const backslash = unescapeString('a\\\\tb');
  return control === 'a\tb\n' && quote === "it's" && backslash === 'a\\tb';
}
// All three numeric spellings name the same character.
function testNumericEscapes() {
  const spellings = ['\\x41', '\\u0041', '\\u{41}'];
  return spellings.every(spelling => unescapeString(spelling) === 'A');
}
// Text without escapes stays as it is.
function testPlainText() {
  return unescapeString('a-b') === 'a-b';
}
export const tests = [
  testCharacterEscapes,
  testNumericEscapes,
  testPlainText,
];
