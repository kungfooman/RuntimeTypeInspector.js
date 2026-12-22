import {getTypeKeys, keyNames} from './getTypeKeys.js';
import {classes } from './registerClass.js';
import {typedefs} from './registerTypedef.js';
/**
 * Keys that `keyof` admits for a type. A union only guarantees the keys all
 * of its members share, however deep it sits below utility types, while an
 * intersection has the keys of every member.
 * @example
 * // input: a union of {0: string, a: number} and {0: string, b: number}
 * keyofKeys(expandType('{0: string, a: number} | {0: string, b: number}'), console.warn); // [0]
 * @example
 * keyofKeys(expandType('{a: string} & {b: string}'), console.warn); // ['a', 'b']
 * keyofKeys('Unregistered', () => undefined); // undefined
 * @param {*} type - The type whose keys are read.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {*[]|undefined} The keys, undefined when a part is unresolvable.
 */
function keyofKeys(type, warn, depth = 0) {
  if (depth > 25) {
    warn('keyofKeys: exceeded depth, possible circular type.');
    return undefined;
  }
  /**
   * @param {*} part - A type nested in this one.
   * @returns {*[]|undefined} Its keys.
   */
  const read = (part) => keyofKeys(part, warn, depth + 1);
  if (typeof type === 'string' && !classes[type] && typedefs[type]) {
    return read(typedefs[type]);
  }
  if (type?.type === 'atom') {
    return read(type.atomType);
  }
  if (type?.type === 'union') {
    /** @type {(*[]|undefined)[]} */
    const [first, ...others] = type.members.map(read);
    if (!first || others.includes(undefined)) {
      return undefined;
    }
    return first.filter((key) => others.every((keys) => keys?.includes(key)));
  }
  if (type?.type === 'intersection') {
    const primitives = ['string', 'number', 'boolean', 'bigint', 'symbol'];
    /** @type {{members: *[]}} */
    const {members} = type;
    const parts = members.filter((member) => !primitives.includes(member)).map(read);
    return parts.includes(undefined) ? undefined : [...new Set(parts.flat())];
  }
  if (type?.type === 'reference' && type.args?.length) {
    const [base, names] = type.args;
    if (['Partial', 'Required', 'Readonly', 'NoInfer'].includes(type.name)) {
      return read(base);
    }
    if (type.name === 'Omit') {
      const omitted = keyNames(names, warn, depth + 1);
      return omitted && read(base)?.filter((key) => !omitted.includes(key));
    }
  }
  return getTypeKeys(type, warn, depth + 1);
}
export {keyofKeys};
