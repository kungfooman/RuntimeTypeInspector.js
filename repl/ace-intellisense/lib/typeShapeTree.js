/**
 * @typedef {object} TypeShapeRow
 * @property {string} label - The row text the sidebar shows.
 * @property {string} kind - One of member, element, property or typeparam.
 * @property {import('typescript').Symbol|undefined} symbol - The named handle, if any.
 * @property {import('typescript').Type|undefined} type - The type the row digs into.
 */
/**
 * Breaks a hovered type into clickable dig rows, because the sidebar digs
 * through symbol and type handles, never through rendered strings. Generic
 * instantiations offer one row per tracked input first, so `Pick<Todo,
 * "title">` shows `T = Todo` before its members: the inputs are what make
 * the specific case interesting. Unions and intersections offer one row per
 * member, tuples one row per indexed element, arrays a single element row
 * instead of their method flood, and every other object one row per
 * property, so each name the hover shows becomes a way deeper. Aliases need
 * no row of their own: the crumb header already names them, and a row
 * pointing at the current type would loop.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').Type|undefined} type - The hovered type, if any.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @returns {Array<TypeShapeRow>} One row per diggable part.
 * @example
 * typeShapeTree(ts, unionType, checker); // returns two member rows
 */
import {expandedTypeString} from './expandedTypeString.js';
import {isReadonlyArrayType} from './isReadonlyArrayType.js';
import {genericTargetInfo} from './genericTargetInfo.js';
export function typeShapeTree(ts, type, typeChecker) {
  if (type === undefined) {
    return [];
  }
  /** @type {Array<TypeShapeRow>} */
  const rows = [];
  const info = genericTargetInfo(ts, type, typeChecker);
  if (info !== undefined) {
    info.params.forEach((param, index) => {
      const argType = info.argTypes[index];
      if (argType === undefined || argType.isTypeParameter()) {
        return;
      }
      if (param.symbol === undefined) {
        return;
      }
      const argText = expandedTypeString(ts, argType, typeChecker, true, 0);
      let suffix = '';
      if (param.constraint !== undefined) {
        const constraintText = expandedTypeString(ts, param.constraint, typeChecker, true, 0);
        suffix = ' (extends ' + constraintText + ')';
      }
      rows.push({
        label: param.name + ' = ' + argText + suffix,
        kind: 'typeparam',
        symbol: param.symbol,
        type: argType,
      });
    });
  }
  if (type.isUnion() || type.isIntersection()) {
    return rows.concat(type.types.map((member) => {
      return {
        label: expandedTypeString(ts, member, typeChecker, true, 0),
        kind: 'member',
        symbol: member.aliasSymbol,
        type: member,
      };
    }));
  }
  // Tuple references carry the flag on their target, not on the reference
  // itself, so both shapes must be checked before the property fallback
  // drowns the indices in array methods.
  const target = type.target;
  const isTuple = ((type.objectFlags & ts.ObjectFlags.Tuple) !== 0) ||
    (target !== undefined && (target.objectFlags & ts.ObjectFlags.Tuple) !== 0);
  if (isTuple) {
    const elements = typeChecker.getTypeArguments(type);
    return rows.concat(elements.map((element, index) => {
      return {
        label: index + ': ' + expandedTypeString(ts, element, typeChecker, true, 0),
        kind: 'element',
        symbol: undefined,
        type: element,
      };
    }));
  }
  if (isReadonlyArrayType(ts, typeChecker, type) || typeChecker.isArrayType(type)) {
    const element = type.typeArguments[0];
    return rows.concat([{
      label: 'element: ' + expandedTypeString(ts, element, typeChecker, true, 0),
      kind: 'element',
      symbol: undefined,
      type: element,
    }]);
  }
  return rows.concat(type.getProperties().map((property) => {
    const propertyType = typeChecker.getTypeOfSymbol(property);
    return {
      label: property.name + ': ' + expandedTypeString(ts, propertyType, typeChecker, true, 0),
      kind: 'property',
      symbol: property,
      type: propertyType,
    };
  }));
}
