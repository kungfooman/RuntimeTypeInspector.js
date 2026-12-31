/**
 * Wraps an operand in parentheses when its leading comments end a line.
 * `return`, `throw` and `yield` must not be followed by a line break: the
 * statement would end there, so `return` would silently give `undefined`.
 * @param {string} source - The printed operand, including its leading comments.
 * @returns {string} The operand, safe to print after the keyword.
 * @example
 * keepOnLine('/** Doc. *\/ \nfunction () {}'); // '(/** Doc. *\/ \nfunction () {})'
 * @example
 * keepOnLine('/* why *\/ value'); // '/* why *\/ value'
 */
function keepOnLine(source) {
  const head = source.match(/^(?:\s|\/\*[^]*?\*\/|\/\/[^\n]*(?:\n|$))*/);
  if (!head?.[0].includes('\n')) {
    return source;
  }
  return `(${source})`;
}
export {keepOnLine};
