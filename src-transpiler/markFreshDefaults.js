import {wrapNestedLiterals} from './wrapNestedLiterals.js';
/** @import {Node} from '@babel/types' */
/**
 * Marks the object literals in the defaults of a destructured parameter as
 * fresh, nested ones included, so an excess property in them is reported like
 * one in a call. Mutates the given nodes.
 * @example
 * const [statement] = parse('function test({a = {b: 1}}) {}').program.body;
 * const [pattern] = statement.params;
 * markFreshDefaults(pattern);
 * pattern.properties[0].value.right.callee.name; // 'markFresh'
 * @param {Node|null} pattern - Parameter, a part of its pattern or null for a hole.
 */
function markFreshDefaults(pattern) {
  if (pattern?.type === 'AssignmentPattern') {
    pattern.right = wrapNestedLiterals(pattern.right);
    markFreshDefaults(pattern.left);
  } else if (pattern?.type === 'ObjectPattern') {
    pattern.properties.forEach(markFreshDefaults);
  } else if (pattern?.type === 'ObjectProperty') {
    markFreshDefaults(pattern.value);
  } else if (pattern?.type === 'ArrayPattern') {
    pattern.elements.forEach(markFreshDefaults);
  }
}
export {markFreshDefaults};
