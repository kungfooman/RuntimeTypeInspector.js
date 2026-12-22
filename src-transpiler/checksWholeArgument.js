/** @import {Node} from '@babel/types' */
/** @import {ExpandedType} from './expandedType.js' */
import {isObjectNode} from './isObjectNode.js';
/**
 * Whether a parameter is checked through the argument as it was passed,
 * because no declared variable holds the documented value: a pattern
 * drops the name of the value it takes apart. A defaulted object pattern is
 * checked variable by variable while its property types are written out.
 * @example
 * const [statement] = parse('function test({a}) {}').program.body;
 * checksWholeArgument(statement.params[0], expandType('{a: number}')); // true
 * @example
 * const [statement] = parse('function test({a} = {a: 1}) {}').program.body;
 * checksWholeArgument(statement.params[0], expandType('{a: number}')); // false
 * checksWholeArgument(statement.params[0], expandType('Bag')); // true
 * @param {Node} param - Babel parameter node.
 * @param {ExpandedType} type - The documented type of the parameter.
 * @returns {boolean} True when the check has to read the passed argument.
 */
function checksWholeArgument(param, type) {
  if (param.type === 'ObjectPattern' || param.type === 'ArrayPattern') {
    return true;
  }
  if (param.type !== 'AssignmentPattern' || param.left.type !== 'ObjectPattern') {
    return false;
  }
  const properties = isObjectNode(type) ? type.properties : undefined;
  return !properties || Object.keys(properties).length === 0;
}
export {checksWholeArgument};
