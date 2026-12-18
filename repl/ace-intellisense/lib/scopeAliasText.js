/**
 * Spells a scratch generic alias that re-declares the view's parameters
 * around a box's written body, because applying that alias to the input
 * values lets the checker substitute them, enforce every constraint and
 * report its own errors, where substituting text by hand could not. The
 * document language decides the spelling: a `type` alias for TypeScript, a
 * typedef with one constrained template tag per parameter for JavaScript.
 * @param {string} exampleFile - The service file name, `example.ts` or `example.js`.
 * @param {string} scopeName - The scratch alias name.
 * @param {Array<{name: string, constraint: string|undefined}>} params - The view parameters with their written constraints.
 * @param {string} body - The written body of the box.
 * @returns {string} The text to append, on lines of its own.
 * @example
 * scopeAliasText('example.ts', '__DigScope__', [{name: 'Name', constraint: 'string'}], '`hello ${Name}`');
 * // returns '\ntype __DigScope__<Name extends string> = `hello ${Name}`;\n'
 * @example
 * scopeAliasText('example.js', '__DigScope__', [{name: 'Name', constraint: 'string'}], '`hello ${Name}`');
 * // returns '\n/**\n * @template {string} Name\n * @typedef {`hello ${Name}`} __DigScope__\n *\/\n'
 */
export function scopeAliasText(exampleFile, scopeName, params, body) {
  if (exampleFile.endsWith('.ts')) {
    const declared = params.map((param) => {
      if (param.constraint === undefined) {
        return param.name;
      }
      return param.name + ' extends ' + param.constraint;
    });
    return '\ntype ' + scopeName + '<' + declared.join(', ') + '> = ' + body + ';\n';
  }
  const templates = params.map((param) => {
    if (param.constraint === undefined) {
      return ' * @template ' + param.name + '\n';
    }
    return ' * @template {' + param.constraint + '} ' + param.name + '\n';
  });
  return '\n/**\n' + templates.join('') + ' * @typedef {' + body + '} ' + scopeName + '\n */\n';
}
