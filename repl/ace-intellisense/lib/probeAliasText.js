/**
 * Spells the probe alias the dig appends to the service copy of the file,
 * because the document language decides which alias syntax is legal: a
 * TypeScript file takes a `type` alias, while a JavaScript file only accepts
 * a JSDoc typedef and reports a `type` alias as TypeScript only syntax.
 * @param {string} exampleFile - The service file name, `example.ts` or `example.js`.
 * @param {string} probeName - The alias name the probe declares.
 * @param {string} reference - The type expression to evaluate.
 * @returns {string} The text to append, on lines of its own.
 * @example
 * probeAliasText('example.ts', '__DigProbe__', 'Flip<Todo, 1>');
 * // returns '\ntype __DigProbe__ = Flip<Todo, 1>;\n'
 * @example
 * probeAliasText('example.js', '__DigProbe__', 'Flip<Todo, 1>');
 * // returns '\n/** @typedef {Flip<Todo, 1>} __DigProbe__ *\/\n'
 */
export function probeAliasText(exampleFile, probeName, reference) {
  if (exampleFile.endsWith('.ts')) {
    return '\ntype ' + probeName + ' = ' + reference + ';\n';
  }
  return '\n/** @typedef {' + reference + '} ' + probeName + ' */\n';
}
