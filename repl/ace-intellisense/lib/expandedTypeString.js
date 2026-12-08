/**
 * Renders a type with its aliases optionally suppressed, so `type z = y | 4`
 * hovers as `1 | 2 | 3 | 4` instead of `y | 4`. Unions sort numerically when
 * every member is a number literal and lexically otherwise, tuples print
 * with their readonly prefix, and arrays print structurally, because the
 * tooltip must show the shape, never the name that hides it.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').Type} type - The type to render.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {boolean} preserveAlias - Keep alias names instead of expanding them.
 * @param {number} formatFlags - The TypeFormatFlags for leaf rendering.
 * @param {boolean} [isRoot] - True for the outer call, false inside recursion.
 * @returns {string} The expanded type string.
 * @example
 * expandedTypeString(ts, unionType, checker, false, 0);
 * // returns '1 | 2 | 3 | 4'
 */
import {isReadonlyArrayType} from './isReadonlyArrayType.js';
export function expandedTypeString(ts, type, typeChecker, preserveAlias, formatFlags, isRoot) {
  if (!type) {
    return '';
  }
  const nested = isRoot === false;
  if (preserveAlias && nested && type.aliasSymbol !== undefined) {
    return typeChecker.typeToString(type, undefined, formatFlags);
  }
  const saved = type.aliasSymbol;
  if (!preserveAlias) {
    type.aliasSymbol = undefined;
  }
  let rendered;
  if (type.isUnion()) {
    const members = type.types.map(member => expandedTypeString(ts, member, typeChecker, preserveAlias, formatFlags, false));
    const isBooleanLiteral = (member) => (member.flags & ts.TypeFlags.BooleanLiteral) !== 0;
    const allBoolean = type.types.length === 2 && type.types.every(isBooleanLiteral);
    const allNumbers = type.types.every(member => (member.flags & ts.TypeFlags.NumberLiteral) !== 0);
    if (allBoolean) {
      rendered = 'boolean';
    } else {
      if (allNumbers) {
        members.sort((left, right) => Number(left) - Number(right));
      } else {
        members.sort();
      }
      rendered = members.join(' | ');
    }
  } else if (type.isIntersection()) {
    const members = type.types.map(member => expandedTypeString(ts, member, typeChecker, preserveAlias, formatFlags, false));
    rendered = members.join(' & ');
  } else if ((type.objectFlags & ts.ObjectFlags.Tuple) !== 0) {
    const prefix = type.target.readonly ? 'readonly ' : '';
    const elements = typeChecker.getTypeArguments(type);
    const renderedElements = elements.map(element => expandedTypeString(ts, element, typeChecker, preserveAlias, formatFlags, false));
    rendered = prefix + '[' + renderedElements.join(', ') + ']';
  // Readonly comes first because isArrayType also matches readonly arrays,
  // which would otherwise lose the readonly prefix.
  } else if (isReadonlyArrayType(ts, typeChecker, type)) {
    rendered = 'readonly ' + expandedTypeString(ts, type.typeArguments[0], typeChecker, preserveAlias, formatFlags, false) + '[]';
  } else if (typeChecker.isArrayType(type)) {
    rendered = expandedTypeString(ts, type.typeArguments[0], typeChecker, preserveAlias, formatFlags, false) + '[]';
  } else {
    rendered = typeChecker.typeToString(type, undefined, formatFlags);
  }
  type.aliasSymbol = saved;
  return rendered;
}
