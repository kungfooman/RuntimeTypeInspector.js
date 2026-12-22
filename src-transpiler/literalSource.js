import {unescapeString} from './unescapeString.js';
/**
 * Source of a string literal type without escape sequences, so the runtime
 * gets the text itself by removing the outer quotes. Property names resolve
 * their escapes as well, which lets `Pick<T, 'it\'s'>` find its key.
 * @example
 * literalSource("'a'"); // "'a'"
 * literalSource("'it\\'s'"); // "'it's'"
 * @param {string} source - The literal as written, quotes included.
 * @returns {string} The literal between the same outer quotes.
 */
function literalSource(source) {
  if (!/^(['"])[^]*\1$/.test(source) || !source.includes('\\')) {
    return source;
  }
  return source[0] + unescapeString(source.slice(1, -1)) + source[0];
}
export {literalSource};
