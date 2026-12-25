import {coversKey       } from './coversKey.js';
import {keyNames        } from './getTypeKeys.js';
import {typedefs        } from './registerTypedef.js';
import {keyofKeys       } from './keyofKeys.js';
import {templatePatterns} from './templatePatterns.js';
/**
 * Keys that the key type of a record stands for. Next to single keys the
 * list can hold a whole kind, written as an object with an `atomType` or as an
 * open pattern of a template literal.
 * @example
 * recordKeys(expandType("'a' | number"), console.warn); // ['a', {atomType: 'number'}]
 * @example
 * recordKeys('Unregistered', () => undefined); // undefined
 * @param {*} keyType - The key type.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {*[]|undefined} The keys, undefined when they are unknown.
 */
function recordKeys(keyType, warn, depth = 0) {
  if (depth > 25) {
    return undefined;
  }
  if (keyType === 'string' || keyType === 'number') {
    return [{
      atomType: keyType,
    }];
  }
  if (keyType === 'PropertyKey') {
    return ['string', 'number'].map((atomType) => ({
      atomType,
    }));
  }
  if (keyType === 'never' || keyType === 'symbol') {
    return [];
  }
  if (Object.hasOwn(typedefs, keyType)) {
    return recordKeys(typedefs[keyType], warn, depth + 1);
  }
  if (keyType?.type === 'union') {
    /** @type {*[]} */
    const {members} = keyType;
    const lists = members.map((member) => recordKeys(member, warn, depth + 1));
    return lists.includes(undefined) ? undefined : lists.flat();
  }
  if (keyType?.name === 'Exclude') {
    const [from, excluded] = keyType.args;
    const keys = recordKeys(from, warn, depth + 1);
    const removed = recordKeys(excluded, warn, depth + 1);
    return removed && keys?.filter((key) => !coversKey(removed, key));
  }
  if (keyType?.type === 'templateLiteral') {
    return templatePatterns(keyType)?.map((pattern) => (
      pattern.types.length ? pattern : pattern.quasis[0]
    ));
  }
  if (keyType?.type === 'keyof') {
    return keyofKeys(keyType.argument, warn, depth + 1);
  }
  return keyNames(keyType, warn, depth + 1);
}
export {recordKeys};
