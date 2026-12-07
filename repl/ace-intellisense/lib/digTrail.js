/**
 * @typedef {object} DigCrumb
 * @property {string} label - The crumb text the sidebar shows.
 * @property {import('typescript').Type|undefined} type - The type the crumb shows.
 * @property {import('typescript').Symbol} [symbol] - The handle the crumb came from, if any.
 */
/**
 * @typedef {object} DigTrail
 * @property {Array<DigCrumb>} entries - Every visited crumb in order.
 * @property {number} index - The position of the visible crumb.
 */
/**
 * @typedef {object} DigStep
 * @property {string} direction - One of push, back or forward.
 * @property {DigCrumb} [entry] - The crumb to visit, required for push.
 */
/**
 * Moves the dig trail one step, because the sidebar walks a visited crumb
 * path instead of a tree: pushing after going back drops the forward path,
 * and stepping past either end clamps instead of falling off.
 * @param {DigTrail} trail - The current trail.
 * @param {DigStep} step - The requested move.
 * @returns {DigTrail} The trail after the move.
 * @example
 * digTrail({entries: [], index: -1}, {direction: 'push', entry: crumb});
 * // returns {entries: [crumb], index: 0}
 */
export function digTrail(trail, step) {
  if (step.direction === 'back') {
    return {entries: trail.entries, index: Math.max(0, trail.index - 1)};
  }
  if (step.direction === 'forward') {
    return {entries: trail.entries, index: Math.min(trail.entries.length - 1, trail.index + 1)};
  }
  if (step.direction === 'push' && step.entry !== undefined) {
    const kept = trail.entries.slice(0, trail.index + 1);
    kept.push(step.entry);
    return {entries: kept, index: kept.length - 1};
  }
  return trail;
}
