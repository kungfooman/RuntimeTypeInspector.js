import {typedefs} from './registerTypedef.js';
/**
 * Follows typedef names and finds out whether a type is a union.
 * @param {*} type - The type.
 * @returns {any[]|undefined} The members, or undefined for any other type.
 * @example
 * registerTypedef('AB', {type: 'union', members: ['A', 'B']});
 * unionMembersOf('AB'); // ['A', 'B']
 */
function unionMembersOf(type) {
  let current = type;
  for (let steps = 0; steps < 10; steps++) {
    if (typeof current !== 'string') {
      return current?.type === 'union' ? current.members : undefined;
    }
    current = typedefs[current];
  }
}
export {unionMembersOf};
