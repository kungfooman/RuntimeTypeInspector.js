import {resolveForExtends} from './evaluateCondition.js';
import {unionMembersOf   } from './unionMembersOf.js';
/**
 * The union members that `Exclude` and `Extract` decide about one by one.
 * Members keep the spelling of the source: a member that is resolved down to
 * its last property loses what lies below the depth limit.
 * @param {*} type - The type to take apart.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} [depth] - The depth to detect recursion.
 * @returns {any[]} The members, or just the type itself when it is no union.
 * @example
 * registerTypedef('AB', {type: 'union', members: ['A', 'B']});
 * distributedMembers('AB', console.warn); // ['A', 'B']
 */
function distributedMembers(type, warn, depth = 0) {
  const members = unionMembersOf(type) ?? unionMembersOf(resolveForExtends(type, warn));
  if (!members || depth > 10) {
    return [type];
  }
  return members.flatMap((member) => distributedMembers(member, warn, depth + 1));
}
export {distributedMembers};
