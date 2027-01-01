import {memberKeyName} from './memberKeyName.js';
/** @import {Node} from '@babel/types' */
/**
 * Position of a default inside the parameter it belongs to: the property
 * names and array positions a value passes on its way to the default.
 * @example
 * // the default `1` in `function test({a: [, x = 1]}) {}`
 * const [statement] = parse('function test({a: [, x = 1]}) {}').program.body;
 * const [pattern] = statement.params;
 * const [property] = pattern.properties;
 * const assignment = property.value.elements[1];
 * defaultPath([pattern, property, property.value, assignment]); // ['a', 1]
 * @param {Node[]} nodes - The nodes from the parameter down to the default.
 * @returns {(string|number)[]|undefined} The path, undefined when a computed
 * key or a rest element leaves the position open until runtime.
 */
function defaultPath(nodes) {
  const path = [];
  for (const [index, node] of nodes.entries()) {
    if (node.type === 'RestElement') {
      return undefined;
    }
    if (node.type === 'ObjectProperty') {
      const {key} = node;
      const isLiteral = key.type === 'StringLiteral' || key.type === 'NumericLiteral';
      if (node.computed && !isLiteral) {
        return undefined;
      }
      path.push(memberKeyName(key, identifier => identifier.name));
    } else if (node.type === 'ArrayPattern') {
      path.push(node.elements.indexOf(nodes[index + 1]));
    }
  }
  return path;
}
export {defaultPath};
