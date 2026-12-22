import {inspectType   } from './inspectType.js';
import {options       } from './options.js';
import {substitutedFor} from './substitutedFor.js';
import {typeAtPath    } from './typeAtPath.js';
/**
 * Pass-through check for a default inside a destructured parameter. It runs
 * exactly when the default applies: the passed argument is checked on its
 * own, but it does not hold the values its defaults fill in.
 * @example
 * inspectDefault(1, expandType('{a: number}'), ['a'], 'test', 'options');
 * // 1, and no report
 * @example
 * inspectDefault('one', expandType('{a: number}'), ['a'], 'test', 'options');
 * // 'one', reported as not assignable to number
 * @template Value - The type of the default value.
 * @param {Value} value - The evaluated default.
 * @param {*} expect - The documented type of the parameter or a part of it.
 * @param {(string|number)[]} path - Position of the default in that type.
 * @param {string} loc - String like `BoundingBox#compute`.
 * @param {string} name - Name of the parameter.
 * @param {Record<string, *>} [templates] - Template constraints in scope.
 * @returns {Value} The unchanged value.
 */
function inspectDefault(value, expect, path, loc, name, templates) {
  if (!options.enabled) {
    return value;
  }
  let whole = expect;
  if (templates) {
    // Substitution is memoized by name, but one parameter can have defaults of
    // several types, so the type becomes part of the name here.
    const site = `${name}=${JSON.stringify(expect)}`;
    whole = substitutedFor(expect, loc, site, templates, console.warn);
  }
  const type = typeAtPath(whole, path);
  // A type like `any` says nothing about its members, so neither do we.
  if (type !== undefined) {
    inspectType(value, type, loc, name);
  }
  return value;
}
export {inspectDefault};
