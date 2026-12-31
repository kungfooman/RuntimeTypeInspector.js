/**
 * Collects the names a file imports, from `import` statements and from
 * `@import` comments.
 * @param {import('@babel/types').File} file - The Babel file node.
 * @returns {Set<string>} The local names, so `b` for `{a as b}`.
 * @example
 * const file = parse('import {a as b} from "./a.js";', parserOptions);
 * importedNames(file); // Set {'b'}
 */
function importedNames(file) {
  /** @type {Set<string>} */
  const names = new Set();
  for (const statement of file.program.body) {
    if (statement.type === 'ImportDeclaration') {
      statement.specifiers.forEach(({local}) => names.add(local.name));
    }
  }
  for (const {value} of file.comments ?? []) {
    const text = value.replace(/^\s*\*/gm, ' ');
    for (const [, clause] of text.matchAll(/@import\s([^'"@]*?)\sfrom\s*['"]/g)) {
      for (const part of clause.replace(/[{}]/g, ',').split(',')) {
        // The local name comes last: `a as b`, `* as b`, `type b` or `b`.
        const name = part.trim().split(/\s+/).pop();
        if (name) {
          names.add(name);
        }
      }
    }
  }
  return names;
}
export {importedNames};
