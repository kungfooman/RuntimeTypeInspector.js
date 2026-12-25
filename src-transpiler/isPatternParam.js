/** @import {Node} from '@babel/types' */
/**
 * Whether a parameter takes its argument apart, with or without a default.
 * Such a parameter has no variable holding the documented value, so its check
 * has to read the argument as it was passed. Checking the declared variables
 * instead would miss everything the pattern does not name.
 * @example
 * const [statement] = parse('function test({a: x} = {a: 1}) {}').program.body;
 * isPatternParam(statement.params[0]); // true
 * @example
 * const [statement] = parse('function test(a = {}) {}').program.body;
 * isPatternParam(statement.params[0]); // false
 * @param {Node} param - Babel parameter node.
 * @returns {boolean} True for object and array patterns.
 */
function isPatternParam(param) {
  const {type} = param.type === 'AssignmentPattern' ? param.left : param;
  return type === 'ObjectPattern' || type === 'ArrayPattern';
}
export {isPatternParam};
