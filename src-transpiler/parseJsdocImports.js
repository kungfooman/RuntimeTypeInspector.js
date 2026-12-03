/** @typedef {import('@babel/types').Node} Node */
/**
 * A single JSDoc `@import` entry: the names the file asks for and the module
 * they come from, e.g. `@import {A, B} from './types.js'` yields
 * `{names: ['A', 'B'], source: './types.js'}`. Default (`@import Foo from`)
 * and namespace (`@import * as lib from`) forms yield an empty name list:
 * their members arrive qualified (`lib.X`), which never names a bare
 * typedef to harvest, so there is nothing to resolve.
 * @typedef {object} JsdocImport
 * @property {string[]} names - The requested bare names.
 * @property {string} source - The module specifier.
 */
/**
 * Reads JSDoc `@import` entries out of a comment block value, so the
 * transpiler can follow type-only imports to their home file. Only the
 * single-line `@import ... from '...'` shape is read: anything else (a
 * missing source, an unparseable list) yields no entry, and the import
 * stays unresolved exactly like today.
 * @example
 * parseJsdocImports('* @import {A, B} from \'./types.js\'').length;
 * @param {string} value - The comment block text.
 * @returns {JsdocImport[]} The import entries in order.
 */
function parseJsdocImports(value) {
  // Comment stars and newlines carry no meaning inside `@import`, so the
  // whole block reads as one line: multi-line name lists (the Leaflet
  // norm) parse exactly like single-line ones.
  const flat = value.split('\n').map((raw) => {
    let line = raw.trim();
    if (line.startsWith('*')) {
      line = line.slice(1).trim();
    }
    return line;
  }).join(' ');
  const out = [];
  const parts = flat.split('@import');
  for (const part of parts.slice(1)) {
    const text = part.trim();
    const fromIndex = text.lastIndexOf(' from ');
    if (fromIndex < 0) {
      continue;
    }
    const head = text.slice(0, fromIndex).trim();
    let source = text.slice(fromIndex + ' from '.length).trim();
    if (source.length >= 2 && (source.startsWith('\'') || source.startsWith('"'))) {
      source = source.slice(1, -1);
    }
    if (!source) {
      continue;
    }
    if (head.startsWith('{') && head.endsWith('}')) {
      const names = head.slice(1, -1).split(',').map((name) => name.trim()).filter((name) => name);
      if (names.length) {
        out.push({names, source});
      }
      continue;
    }
  }
  return out;
}
export {parseJsdocImports};
