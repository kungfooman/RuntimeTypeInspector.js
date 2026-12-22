import {isArrayNode     } from './isArrayNode.js';
import {isExpandedObject} from './isExpandedObject.js';
import {isObjectNode    } from './isObjectNode.js';
import {memberKeyName   } from './memberKeyName.js';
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
 * the value side: `{a: x}` declares `x`, and `{a: {b}}` declares `b`. The
 * result is all or nothing: when one position has no type of its own (a named
 * type, a computed key, a rest element, a labelled tuple member), checking
 * the remaining variables would miss it, so there are no bindings at all.
 * @example
 * // pattern: the first parameter of `function test({a: x}) {}`
 * const [statement] = parse('function test({a: x}) {}').program.body;
 * patternBindings(statement.params[0], expandType('{a: number}'));
 * // [{name: 'x', type: 'number'}]
 * @example
 * // the properties of a named type are only known at runtime
 * patternBindings(statement.params[0], expandType('Bag')); // undefined
 * @param {Node} pattern - Babel pattern node.
 * @param {ExpandedType} type - The expanded type of the destructured value.
 * @returns {PatternBinding[]|undefined} The declared variables in source
 * order, undefined when a position cannot be typed.
 */
function patternBindings(pattern, type) {
  if (pattern.type === 'Identifier') {
    const {name} = pattern;
    return [{name, type}];
  }
  if (pattern.type === 'AssignmentPattern') {
    return patternBindings(pattern.left, type);
  }
  /** @type {PatternBinding[]} */
  const bindings = [];
  if (pattern.type === 'ObjectPattern' && isObjectNode(type) && type.properties) {
    for (const property of pattern.properties) {
      if (property.type !== 'ObjectProperty' || property.computed) {
        return undefined;
      }
      const {key, value} = property;
      const keyName = memberKeyName(key, identifier => identifier.name);
      if (!Object.hasOwn(type.properties, keyName)) {
        return undefined;
      }
      const nested = patternBindings(value, type.properties[keyName]);
      if (!nested) {
        return undefined;
      }
      bindings.push(...nested);
    }
    return bindings;
  }
  const tuple = isExpandedObject(type) && type.type === 'tuple' ? type : undefined;
  const array = isArrayNode(type) ? type : undefined;
  if (pattern.type === 'ArrayPattern' && (tuple || array)) {
    for (const [index, element] of pattern.elements.entries()) {
      if (!element) {
        continue;
      }
      const elementType = tuple ? tuple.elements[index] : array?.elementType;
      const kind = isExpandedObject(elementType) ? elementType.type : undefined;
      if (elementType === undefined || kind === 'tupleMember' || kind === 'rest') {
        return undefined;
      }
      const nested = patternBindings(element, elementType);
      if (!nested) {
        return undefined;
      }
      bindings.push(...nested);
    }
    return bindings;
  }
  return undefined;
}
export {patternBindings};
