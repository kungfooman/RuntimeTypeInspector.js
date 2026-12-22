import {isArrayNode     } from './isArrayNode.js';
import {isExpandedObject} from './isExpandedObject.js';
import {isObjectNode    } from './isObjectNode.js';
/** @import {Node} from '@babel/types' */
/** @import {ExpandedType} from './expandedType.js' */
/**
 * @typedef {object} PatternBinding
 * @property {string} name - The variable the pattern declares.
 * @property {ExpandedType} type - The type documented at that position.
 */
/**
 * Pairs every variable a destructuring pattern declares with the type at its
 * position. A property key only selects the type, the declared variable is on
 * the value side: `{a: x}` declares `x`, and `{a: {b}}` declares `b`. Holes
 * and rest elements carry no checkable type and are skipped. Positions whose
 * type cannot be looked up statically are reported through `warn`.
 * @example
 * // pattern: the first parameter of `function test({a: x}) {}`
 * const [statement] = parse('function test({a: x}) {}').program.body;
 * patternBindings(statement.params[0], expandType('{a: number}'), console.warn);
 * // [{name: 'x', type: 'number'}]
 * @param {Node} pattern - Babel pattern node.
 * @param {ExpandedType} type - The expanded type of the destructured value.
 * @param {(message: string) => void} warn - Receives unresolvable positions.
 * @returns {PatternBinding[]} The declared variables in source order.
 */
function patternBindings(pattern, type, warn) {
  if (pattern.type === 'Identifier') {
    const {name} = pattern;
    return [{name, type}];
  }
  if (pattern.type === 'AssignmentPattern') {
    return patternBindings(pattern.left, type, warn);
  }
  /** @type {PatternBinding[]} */
  const bindings = [];
  if (pattern.type === 'ObjectPattern' && isObjectNode(type) && type.properties) {
    for (const property of pattern.properties) {
      if (property.type !== 'ObjectProperty') {
        continue;
      }
      const {key, value, computed} = property;
      if (computed || key.type !== 'Identifier') {
        warn('patternBindings> only plain identifier keys are looked up');
        continue;
      }
      if (!Object.hasOwn(type.properties, key.name)) {
        warn(`patternBindings> missing subtype information in JSDoc for ${key.name}`);
        continue;
      }
      bindings.push(...patternBindings(value, type.properties[key.name], warn));
    }
    return bindings;
  }
  const tuple = isExpandedObject(type) && type.type === 'tuple' ? type : undefined;
  const array = isArrayNode(type) ? type : undefined;
  if (pattern.type === 'ArrayPattern' && (tuple || array)) {
    pattern.elements.forEach((element, index) => {
      if (!element || element.type === 'RestElement') {
        return;
      }
      const elementType = tuple ? tuple.elements[index] : array?.elementType;
      const kind = isExpandedObject(elementType) ? elementType.type : undefined;
      if (elementType === undefined || kind === 'tupleMember' || kind === 'rest') {
        warn(`patternBindings> no plain tuple element type at index ${index}`);
        return;
      }
      bindings.push(...patternBindings(element, elementType, warn));
    });
    return bindings;
  }
  warn(`patternBindings> cannot look into the type of a nested ${pattern.type}`);
  return bindings;
}
export {patternBindings};
