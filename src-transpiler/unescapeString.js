const controlCharacters = new Map([
  ['n', '\n'],
  ['t', '\t'],
  ['r', '\r'],
  ['b', '\b'],
  ['f', '\f'],
  ['v', '\v'],
  ['0', '\0'],
]);
/**
 * Resolves the escape sequences of a string literal body, so a key written
 * as `'a\tb'` in a type names the same property as it does in code.
 * @example
 * unescapeString('a\\tb'); // 'a', a tab, 'b'
 * unescapeString("it\\'s"); // "it's"
 * @example
 * unescapeString('\\u{1F600}') === '\u{1F600}'; // true
 * @param {string} text - Literal source without its quotes.
 * @returns {string} The text the literal stands for.
 */
function unescapeString(text) {
  const pattern = /\\(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2})|([^]))/gi;
  return text.replace(pattern, (_, codePoint, unicode, hex, character) => {
    const digits = codePoint ?? unicode ?? hex;
    if (digits) {
      return String.fromCodePoint(parseInt(digits, 16));
    }
    return controlCharacters.get(character) ?? character;
  });
}
export {unescapeString};
