import {keyofKeys} from './keyofKeys.js';
/**
 * The type `keyof` stands for, a union of its keys. Names are always quoted,
 * so a key called like a type is not mistaken for that type.
 * @example
 * keyofType(expandType('{0: string, a: number}'), console.warn);
 * // {type: 'union', members: [0, '"a"']}
 * @example
 * keyofType('Unregistered', () => undefined); // undefined
 * @param {*} type - The type whose keys are wanted.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {{type: 'union', members: *[]}|undefined} The key type, undefined
 * when the keys are unknown.
 */
function keyofType(type, warn) {
  const keys = keyofKeys(type, warn);
  return keys && {
    type: 'union',
    members: keys.map((key) => (typeof key === 'string' ? `"${key}"` : key.atomType ?? key)),
  };
}
export {keyofType};
