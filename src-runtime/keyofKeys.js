import {coversKey    } from './coversKey.js';
import {listKeys     } from './listKeys.js';
import {objectKeys   } from './objectKeys.js';
import {isNumericName} from './isNumericName.js';
import {getTypeKeys, keyNames} from './getTypeKeys.js';
import {nonNullishMembers} from './nonNullishMembers.js';
import {unwrapKeyedType  } from './unwrapKeyedType.js';
// Keys a type admits without naming them.
const anyString = {
  atomType: 'string',
};
const anyNumber = {
  atomType: 'number',
};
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
  const unwrapped = unwrapKeyedType(type, warn);
  if (unwrapped !== undefined) {
    return read(unwrapped);
  }
  if (type?.type === 'typeof') {
    // A registered variable no longer knows how its numeric keys were
    // written, so both kinds count.
    const names = getTypeKeys(type, warn);
    return names?.flatMap((name) => (isNumericName(name) ? [name, Number(name)] : [name]));
  }
  if (type?.type === 'union') {
    /** @type {*[]} */
    const lists = type.members.map(read);
    if (lists.includes(undefined)) {
      return undefined;
    }
    const shared = lists.flat().filter((key) => lists.every((keys) => coversKey(keys, key)));
    return shared.filter((key, index) => !coversKey(shared.slice(0, index), key));
  }
  if (['array', 'tuple'].includes(type?.type) || type?.name === 'ReadonlyArray') {
    return [anyNumber, ...listKeys(type)];
  }
  if (type?.type === 'record') {
    const {key} = type;
    /** @type {*[]} */
    const kinds = key?.type === 'union' ? key.members : [key];
    const keys = kinds.map((kind) => {
      if (kind === 'string') {
        return [anyString];
      }
      return kind === 'number' ? [anyNumber] : getTypeKeys(kind, warn, depth + 1);
    });
    return keys.includes(undefined) ? undefined : keys.flat();
  }
  if (type?.indexSignatures) {
    // Properties are text underneath, so a text signature takes numbers too.
    /** @type {*[]} */
    const signatures = type.indexSignatures;
    const isText = signatures.some(({indexParameters}) => (
      indexParameters[0].paramType === 'string'
    ));
    return [...objectKeys(type), anyNumber, ...isText ? [anyString] : []];
  }
  if (type?.type === 'intersection') {
    const primitives = ['string', 'number', 'boolean', 'bigint', 'symbol'];
    /** @type {{members: *[]}} */
    const {members} = type;
    const objects = members.filter((member) => !primitives.includes(member?.type ?? member));
    const parts = objects.map(read);
    return parts.includes(undefined) ? undefined : [...new Set(parts.flat())];
  }
  if (type?.name === 'NonNullable') {
    return read({
      type: 'union',
      members: nonNullishMembers(type.args[0], warn),
    });
  }
  if (type?.name === 'Omit') {
    const [base, names] = type.args;
    const omitted = keyNames(names, warn, depth + 1);
    return omitted && read(base)?.filter((key) => !omitted.includes(key));
  }
  return getTypeKeys(type, warn, depth + 1);
}
export {keyofKeys};
