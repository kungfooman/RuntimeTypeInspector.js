import {readFileSync} from 'fs';
import {dirname, join} from 'path';
import {createRequire    } from 'module';
import {parse            } from '@babel/parser';
import {ts2js            } from './ts2js.js';
import {parserOptions    } from './parserOptions.js';
import {heritageBases    } from './heritageBases.js';
import {parseJSDocTypedef} from './jsdoc-parsing-depfree/parseJSDocTypedef.js';
// Library text and declaration index, read once per process: the DOM
// library is 1.8MB, so rescanning it per file would tax every transpile.
// Entries map a name to its first declaration slice (interfaces and
// type aliases alike; lib.dom.d.ts declares each name once, so
// first-wins loses nothing); misses stay misses, exactly like the `.ts`
// harvester's unresolvable imports.
let libText;
let libIndex;
/**
 * Resolves TypeScript's DOM library file through the bundled `typescript`
 * dependency: the same source tsc itself reads with `--lib dom`, so
 * harvested shapes agree with the checker by construction. Anything
 * unresolvable (no `typescript` package, no file) yields undefined, and
 * the caller harvests nothing instead of guessing.
 * @returns {string|undefined} The library path or undefined.
 */
function resolveLibPath() {
  try {
    const require = createRequire(import.meta.url);
    const typescriptMain = require.resolve('typescript');
    return join(dirname(typescriptMain), 'lib.dom.d.ts');
  } catch {
    return undefined;
  }
}
/**
 * Indexes every top-level `interface` and `type` declaration by name.
 * Comment lines never match: JSDoc bodies start with ` *`, so a
 * declaration keyword at line start (modulo indentation and `export` /
 * `declare` prefixes) is always real.
 * @param {string} source - The library text.
 * @returns {Map<string, {kind: string, start: number}>} Name to declaration.
 */
function indexDeclarations(source) {
  const index = new Map();
  const pattern = /^\s*(?:export\s+)?(?:declare\s+)?(interface|type)\s+(\w+)(?![\w$])/gm;
  let found = pattern.exec(source);
  while (found !== null) {
    const [, kind, name] = found;
    if (!index.has(name)) {
      index.set(name, {
        kind,
        start: found.index,
      });
    }
    found = pattern.exec(source);
  }
  return index;
}
/**
 * End offset (exclusive) of a type alias slice: the first semicolon at
 * depth zero. String and template literals never terminate the scan
 * (`type X = "a;b"` and `` `prefix-${Y}` `` spell semicolons and braces
 * that carry no structure), and neither do angle brackets (`=>` arrows
 * and comparisons are not nesting, while real type arguments never hold
 * a semicolon). Unbalanced input yields undefined.
 * @param {string} source - The library text.
 * @param {number} start - The alias start offset.
 * @returns {number|undefined} The end offset or undefined.
 */
function aliasEnd(source, start) {
  let curly = 0;
  let round = 0;
  let square = 0;
  let index = start;
  while (index < source.length) {
    const char = source[index];
    if (char === "'" || char === '"') {
      const end = skipString(source, index);
      if (end === undefined) {
        return undefined;
      }
      index = end;
      continue;
    }
    if (char === '`') {
      const end = skipTemplate(source, index);
      if (end === undefined) {
        return undefined;
      }
      index = end;
      continue;
    }
    if (char === '{') {
      curly++;
    } else if (char === '}') {
      curly--;
    } else if (char === '(') {
      round++;
    } else if (char === ')') {
      round--;
    } else if (char === '[') {
      square++;
    } else if (char === ']') {
      square--;
    } else if (char === ';' && curly === 0 && round === 0 && square === 0) {
      return index + 1;
    }
    index++;
  }
  return undefined;
}
/**
 * End offset (exclusive) of a quoted string starting at `start`:
 * the closing quote, honoring backslash escapes. Unterminated input
 * yields undefined.
 * @param {string} source - The library text.
 * @param {number} start - The opening quote offset.
 * @returns {number|undefined} The end offset or undefined.
 */
function skipString(source, start) {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
      continue;
    }
    if (source[index] === quote) {
      return index + 1;
    }
    index++;
  }
  return undefined;
}
/**
 * End offset (exclusive) of a template literal starting at `start`:
 * the closing backtick, honoring escapes and `${}` nesting (braces
 * inside substitutions structure the scan, raw braces do not).
 * Unterminated input yields undefined.
 * @param {string} source - The library text.
 * @param {number} start - The opening backtick offset.
 * @returns {number|undefined} The end offset or undefined.
 */
function skipTemplate(source, start) {
  let depth = 0;
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
      continue;
    }
    if (source[index] === '`' && depth === 0) {
      return index + 1;
    }
    if (source[index] === '$' && source[index + 1] === '{') {
      depth++;
      index += 2;
      continue;
    }
    if (source[index] === '}' && depth > 0) {
      depth--;
    }
    index++;
  }
  return undefined;
}
/**
 * Slices one declaration out of the library text: brace matching for
 * interfaces, depth-aware semicolon scan for aliases (object-literal
 * members carry their own semicolons). Unbalanced input yields undefined
 * instead of a half slice.
 * @param {string} source - The library text.
 * @param {{kind: string, start: number}} entry - The index entry.
 * @returns {string|undefined} The declaration slice or undefined.
 */
function sliceDeclaration(source, entry) {
  if (entry.kind === 'interface') {
    const open = source.indexOf('{', entry.start);
    if (open === -1) {
      return undefined;
    }
    let index = open + 1;
    let depth = 1;
    while (index < source.length && depth > 0) {
      if (source[index] === '{') {
        depth++;
      } else if (source[index] === '}') {
        depth--;
      }
      index++;
    }
    if (depth !== 0) {
      return undefined;
    }
    return source.slice(entry.start, index);
  }
  const end = aliasEnd(source, entry.start);
  if (end === undefined) {
    return undefined;
  }
  return source.slice(entry.start, end);
}
/**
 * Reads the DOM library once and indexes its declarations. Failures
 * (missing package, unreadable file) yield an empty index, so harvesting
 * degrades to resolving nothing instead of throwing mid-transpile.
 * @returns {Map<string, {kind: string, start: number}>} The declaration index.
 */
function libDeclarations() {
  if (libIndex) {
    return libIndex;
  }
  libIndex = new Map();
  try {
    const libPath = resolveLibPath();
    if (libPath === undefined) {
      return libIndex;
    }
    libText = readFileSync(libPath, 'utf8');
    libIndex = indexDeclarations(libText);
  } catch {
    libIndex = new Map();
  }
  return libIndex;
}
/**
 * Harvests typedefs for the requested names out of TypeScript's DOM
 * library: each slice converts through `ts2js` (heritage rides as an
 * intersection, quoted event names keep their spelling through
 * `memberKeyName`), and the set closes over `extends` heritage, so a
 * parent joins even when nobody names it directly. Member types stay
 * shallow: a member naming another lib type resolves only when that
 * type is referenced elsewhere, keeping one event map from dragging in
 * half the library. Only indexed declarations resolve; anything else
 * yields nothing, and the reference stays unresolved exactly like today.
 * @example
 * harvestLibTypedefs(['NotALibType'], expandType).typedefs;
 * // {}
 * @param {string[]} names - The requested type names.
 * @param {Function} expandType - Expands a type shorthand to its structure.
 * @returns {{typedefs: Record<string, object>, typedefTemplates: Record<string, string[]>, typedefConstraints: Record<string, unknown[]>}} The harvested typedefs.
 */
function harvestLibTypedefs(names, expandType) {
  const harvested = {
    typedefs: {},
    typedefTemplates: {},
    typedefConstraints: {},
  };
  const index = libDeclarations();
  if (index.size === 0) {
    return harvested;
  }
  const all = {};
  const templates = {};
  const constraints = {};
  const silent = () => {};
  const slices = new Map();
  const convert = (name) => {
    const entry = index.get(name);
    if (!entry) {
      return;
    }
    let slice = slices.get(name);
    if (slice === undefined) {
      slice = sliceDeclaration(libText, entry);
      slices.set(name, slice);
    }
    if (slice === undefined) {
      return;
    }
    let converted;
    try {
      converted = ts2js(slice);
    } catch {
      return;
    }
    let ast;
    try {
      ast = parse(converted, parserOptions);
    } catch {
      return;
    }
    for (const comment of ast.comments ?? []) {
      parseJSDocTypedef(all, templates, silent, comment, expandType, constraints);
    }
  };
  const wanted = new Set(names);
  const queue = [...wanted];
  while (queue.length) {
    const name = queue.pop();
    if (harvested.typedefs[name] || !index.has(name)) {
      continue;
    }
    convert(name);
    if (!all[name]) {
      continue;
    }
    harvested.typedefs[name] = all[name];
    if (templates[name]) {
      harvested.typedefTemplates[name] = templates[name];
    }
    if (constraints[name]) {
      harvested.typedefConstraints[name] = constraints[name];
    }
    // Heritage only: parents join so `keyof` sees inherited members,
    // while member types stay shallow (see the function JSDoc).
    const slice = slices.get(name);
    if (typeof slice === 'string') {
      for (const base of heritageBases(slice)) {
        if (!harvested.typedefs[base] && index.has(base)) {
          queue.push(base);
        }
      }
    }
  }
  return harvested;
}
export {harvestLibTypedefs, libDeclarations, sliceDeclaration};
