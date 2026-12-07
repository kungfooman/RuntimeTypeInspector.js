/**
 * @typedef {object} TypeShapeRow
 * @property {string} label - The row text the sidebar shows.
 * @property {string} kind - One of member, element or property.
 * @property {import('typescript').Symbol|undefined} symbol - The named handle, if any.
 * @property {import('typescript').Type|undefined} type - The type the row digs into.
 */
/**
 * Breaks a hovered type into clickable dig rows, because the sidebar digs
 * through symbol and type handles, never through rendered strings. Unions
 * and intersections offer one row per member, tuples one row per indexed
 * element, arrays a single element row instead of their method flood, and
 * every other object one row per property, so each name the hover shows
 * becomes a way deeper. Aliases need no row of their own: the crumb header
 * already names them, and a row pointing at the current type would loop.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').Type|undefined} type - The hovered type, if any.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @returns {Array<TypeShapeRow>} One row per diggable part.
 * @example
 * typeShapeTree(ts, unionType, checker); // returns two member rows
 */
import {expandedTypeString} from './expandedTypeString.js';
import {isReadonlyArrayType} from './isReadonlyArrayType.js';
export function typeShapeTree(ts, type, typeChecker) {
  if (type === undefined) {
    return [];
  }
  if (type.isUnion() || type.isIntersection()) {
    return type.types.map((member) => {
      return {
        label: expandedTypeString(ts, member, typeChecker, true, 0),
        kind: 'member',
        symbol: member.aliasSymbol,
        type: member,
      };
    });
  }
  // Tuple references carry the flag on their target, not on the reference
  // itself, so both shapes must be checked before the property fallback
  // drowns the indices in array methods.
  const target = type.target;
  const isTuple = ((type.objectFlags & ts.ObjectFlags.Tuple) !== 0) ||
    (target !== undefined && (target.objectFlags & ts.ObjectFlags.Tuple) !== 0);
  if (isTuple) {
    const elements = typeChecker.getTypeArguments(type);
    return elements.map((element, index) => {
      return {
        label: index + ': ' + expandedTypeString(ts, element, typeChecker, true, 0),
        kind: 'element',
        symbol: undefined,
        type: element,
      };
    });
  }
  if (isReadonlyArrayType(ts, typeChecker, type) || typeChecker.isArrayType(type)) {
    const element = type.typeArguments[0];
    return [{
      label: 'element: ' + expandedTypeString(ts, element, typeChecker, true, 0),
      kind: 'element',
      symbol: undefined,
      type: element,
    }];
  }
  return type.getProperties().map((property) => {
    const propertyType = typeChecker.getTypeOfSymbol(property);
    return {
      label: property.name + ': ' + expandedTypeString(ts, propertyType, typeChecker, true, 0),
      kind: 'property',
      symbol: property,
      type: propertyType,
    };
  });
}
