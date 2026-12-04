import {extractNameAndOptionality} from './extractNameAndOptionality.js';
import {annotateOptional         } from '../annotateOptional.js';
import {annotateReadonly         } from '../annotateReadonly.js';
import {extractCurlyContent      } from '../extractCurlyContent.js';
import {braceDepth               } from './braceDepth.js';
/**
 * Parses JSDoc comments to extract and expand typedefs and properties.
 *
 * It iterates through the lines of a `CommentBlock` from the Babel AST,
 * looking for `@typedef` and `@property` annotations. When it finds a
 * typedef, it stores it in the `typedefs` record. When it finds a
 * property, it adds it to the last found typedef if it is an object
 * type. `@template` names preceding a typedef are recorded in
 * `typedefTemplates` so generic references can instantiate, with their
 * constraints (when spelled `@template {Constraint} Name`) expanded
 * alongside into the optional `typedefConstraints` record so argument
 * checks read them without re-parsing.
 * @param {Record<string, object>} typedefs - An object to store typedefs,
 * mapping type names to their expanded definitions.
 * @param {Record<string, string[]>} typedefTemplates - An object to store
 * template parameter names per generic typedef.
 * @param {Console["warn"]} warn - A warn function used for emitting
 * warnings about non-extensible types.
 * @param {import("@babel/types").Comment} comment - A comment extracted
 * from the Babel AST, holding type definitions in a comment block.
 * @param {Function} expandType - A function that takes a type expression
 * as a string and returns the structured representation of the type.
 * @param {Record<string, unknown[]>} [typedefConstraints] - An object to
 * store expanded parameter constraints per generic typedef, parallel to
 * `typedefTemplates` (missing entries mean unconstrained).
 */
function parseJSDocTypedef(
  typedefs,
  typedefTemplates,
  warn,
  comment,
  expandType,
  typedefConstraints,
) {
  const {type, value} = comment;
  if (type !== 'CommentBlock') {
    return;
  }
  const lines = value.split('\n');
  let lastTypedef;
  let pendingTemplates = [];
  let pendingConstraints = [];
  /**
   * End offset (exclusive) of the balanced `{...}` span opening at
   * `open`: nesting counts, so object constraints (`{a: string}`)
   * survive intact where a flat regex would cut them short.
   * Unbalanced input yields undefined.
   * @param {string} line - The trimmed JSDoc line.
   * @param {number} open - The opening brace offset.
   * @returns {number|undefined} The end offset or undefined.
   */
  function constraintEnd(line, open) {
    let depth = 0;
    for (let index = open; index < line.length; index++) {
      if (line[index] === '{') {
        depth++;
      } else if (line[index] === '}') {
        depth--;
        if (depth === 0) {
          return index + 1;
        }
      }
    }
    return undefined;
  }
  /**
   * Expands one constraint source now (sibling parameters stay bare
   * names, resolved by substitution at instantiation): unparseable
   * sources record nothing instead of breaking the transpile, matching
   * how unknown member types degrade.
   * @param {string} source - The constraint text.
   * @returns {unknown} The expanded constraint or undefined.
   */
  function expandConstraint(source) {
    if (!source) {
      return undefined;
    }
    try {
      return expandType(source);
    } catch {
      warn('parseJSDocTypedef> skipping unparseable constraint', {source});
      return undefined;
    }
  }
  /**
   * Splits a leading `readonly ` modifier off an `@property` name span:
   * `readonly b` and `[readonly b]` lose the word, a lone `readonly`
   * (a property actually named that) keeps it. The modifier reading wins
   * on ambiguity, matching how tsc reads `{readonly b: number}`.
   * @param {string} rest - The text after the type braces.
   * @returns {{span: string, readonly: boolean}} The name span and the flag.
   */
  function splitReadonlyPrefix(rest) {
    const trimmed = rest.trim();
    const bracketed = trimmed.startsWith('[');
    const inner = bracketed ? trimmed.slice(1, trimmed.lastIndexOf(']')) : trimmed;
    if (/^readonly\s+[\w$"'`[]/u.test(inner.trim()) === false) {
      return {
        span: rest,
        readonly: false,
      };
    }
    const span = trimmed.replace(/^(\[\s*)?readonly\s+/u, '$1');
    return {
      span,
      readonly: true,
    };
  }
  /**
   * @param {string} line - The trimmed JSDoc line.
   * @returns {boolean} True when the line held a template tag.
   */
  function harvestTemplate(line) {
    const open = line.indexOf('{');
    const head = open === -1 ? line : line.slice(0, open);
    if (/^@template\s/u.test(head)) {
      const end = open === -1 ? undefined : constraintEnd(line, open);
      if (end !== undefined) {
        const constraint = line.slice(open + 1, end - 1).trim();
        const name = line.slice(end).trim().split(' ')[0];
        if (/^[a-zA-Z0-9_$]+$/u.test(name)) {
          pendingTemplates.push(name);
          pendingConstraints.push(expandConstraint(constraint));
          return true;
        }
      }
    }
    let match = line.match(/@template (?:\{.*?\} )?\[([a-zA-Z0-9_$]+)=/);
    if (match) {
      pendingTemplates.push(match[1]);
      pendingConstraints.push(undefined);
      return true;
    }
    match = line.match(/@template ([a-zA-Z0-9_$]+)(?![a-zA-Z0-9_$])/);
    if (match) {
      pendingTemplates.push(match[1]);
      pendingConstraints.push(undefined);
      return true;
    }
    return false;
  }
  const stripped = lines.map((raw) => {
    let line = raw.trim();
    if (line[0] === '*') {
      line = line.slice(1).trim();
    }
    return line;
  });
  for (let i = 0; i < stripped.length; i++) {
    const [line] = stripped.slice(i, i + 1);
    if (line.startsWith('@template')) {
      harvestTemplate(line);
    } else if (line.startsWith('@typedef')) {
      // Inline types may span lines: keep appending continuation lines
      // until the braces balance (the name follows the closing brace,
      // possibly lines later). Stop at the next tag, so `@property`
      // and friends keep their own meaning.
      let buf = line;
      while (braceDepth(buf) > 0) {
        const [next] = stripped.slice(i + 1, i + 2);
        if (i + 1 >= stripped.length || next.startsWith('@')) {
          break;
        }
        buf += '\n' + stripped[++i];
      }
      const {
        content: def,
        nextIndex,
      } = extractCurlyContent(buf);
      let name = buf.substring(nextIndex).trim();
      // Drop description
      [name] = name.split(' ');
      lastTypedef = expandType(def);
      // Ignore self-referencing typedefs from another file here.
      // Covered by the typedef-overwrite fixture test instead.
      if (lastTypedef !== name) {
        typedefs[name] = lastTypedef;
        if (pendingTemplates.length) {
          typedefTemplates[name] = [...pendingTemplates];
          if (typedefConstraints && pendingConstraints.some((entry) => entry !== undefined)) {
            typedefConstraints[name] = [...pendingConstraints];
          }
        }
      }
      pendingTemplates = [];
      pendingConstraints = [];
    } else if (line.startsWith('@property')) {
      // class @property
      if (!lastTypedef) {
        continue;
      }
      const {content, nextIndex} = extractCurlyContent(line);
      const rest = line.substring(nextIndex);
      const propType = expandType(content);
      const {span, readonly} = splitReadonlyPrefix(rest);
      const [name, optional] = extractNameAndOptionality(span);
      // console.log({name, optional, propType});
      const optionalType = annotateOptional(propType, optional);
      const finalType = annotateReadonly(optionalType, readonly);
      if (lastTypedef?.type === 'object') {
        lastTypedef.properties[name] = finalType;
      } else {
        warn("not an extensible type", lastTypedef);
      }
    } else if (line.startsWith('@callback')) {
      const name = line.substring(9).trim();
      typedefs[name] = 'Function';
    }
  }
}
export {parseJSDocTypedef};
