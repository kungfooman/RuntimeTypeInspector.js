import {existsSync, readFileSync} from 'fs';
import {dirname, resolve} from 'path';
import {parse            } from '@babel/parser';
import {ts2js            } from './ts2js.js';
import {parserOptions    } from './parserOptions.js';
import {collectTypeNames } from './collectTypeNames.js';
import {parseJSDocTypedef} from './jsdoc-parsing-depfree/parseJSDocTypedef.js';
/**
 * Resolves a type-only import specifier to a TypeScript file, mirroring
 * how tsc falls back from `./types.js` to `./types.ts` when the
 * JavaScript file is absent. JavaScript targets yield nothing: value
 * imports already execute and register their own typedefs at runtime,
 * while `.ts` files can never load as modules, so only they need
 * harvesting. Anything unresolvable (a bare package, a missing file)
 * yields undefined, and the import stays unresolved like today.
 * @param {string} fromFile - The importing file path.
 * @param {string} source - The import specifier.
 * @returns {string|undefined} The `.ts` path or undefined.
 */
function resolveTsImport(fromFile, source) {
  if (!source.startsWith('.') && !source.startsWith('/')) {
    return undefined;
  }
  const base = resolve(dirname(fromFile), source);
  const candidates = [base];
  if (base.endsWith('.js')) {
    candidates.push(base.slice(0, -'.js'.length) + '.ts');
  } else if (!/\.[a-zA-Z][a-zA-Z0-9]*$/u.test(base)) {
    candidates.push(base + '.ts');
    candidates.push(base + '.js');
  }
  for (const candidate of candidates) {
    if (candidate.endsWith('.ts') && existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}
/**
 * Harvests typedefs for the requested names out of the TypeScript file a
 * JSDoc `@import` points at: converts the file with `ts2js`, reads the
 * resulting typedef comments, and closes the set over same-file heritage
 * (an `extends` parent joins even when nobody imports it directly, since
 * the intersection spelling names it). Only the target file is read —
 * its own imports stay unresolved, so graphs cannot cycle. Every failure
 * (a missing file, an unparsable conversion) yields empty records, and
 * the import stays unresolved exactly like today.
 * @example
 * harvestTsTypedefs({fromFile: 'x.mjs', source: './missing.js', names: ['A']}, expandType).typedefs;
 * @param {object} query - The import to harvest.
 * @param {string} query.fromFile - The importing file path.
 * @param {string} query.source - The import specifier.
 * @param {string[]} query.names - The requested typedef names.
 * @param {Function} expandType - Expands a type shorthand to its structure.
 * @returns {{typedefs: Record<string, object>, typedefTemplates: Record<string, string[]>, typedefConstraints: Record<string, unknown[]>}} The harvested typedefs.
 */
function harvestTsTypedefs({fromFile, source, names}, expandType) {
  const harvested = {
    typedefs: {},
    typedefTemplates: {},
    typedefConstraints: {},
  };
  const target = resolveTsImport(fromFile, source);
  if (!target) {
    return harvested;
  }
  let converted;
  try {
    converted = ts2js(readFileSync(target, 'utf8'));
  } catch {
    return harvested;
  }
  let ast;
  try {
    ast = parse(converted, parserOptions);
  } catch {
    return harvested;
  }
  const all = {};
  const templates = {};
  const constraints = {};
  const silent = () => {};
  for (const comment of ast.comments ?? []) {
    parseJSDocTypedef(all, templates, silent, comment, expandType, constraints);
  }
  const wanted = new Set(names);
  const queue = [...wanted];
  while (queue.length) {
    const name = queue.pop();
    if (harvested.typedefs[name] || !all[name]) {
      continue;
    }
    harvested.typedefs[name] = all[name];
    if (templates[name]) {
      harvested.typedefTemplates[name] = templates[name];
    }
    if (constraints[name]) {
      harvested.typedefConstraints[name] = constraints[name];
    }
    for (const mentioned of collectTypeNames(all[name])) {
      if (!harvested.typedefs[mentioned] && all[mentioned]) {
        queue.push(mentioned);
      }
    }
  }
  return harvested;
}
export {harvestTsTypedefs, resolveTsImport};
