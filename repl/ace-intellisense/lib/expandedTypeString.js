/**
 * Renders a type with its aliases optionally suppressed, so `type z = y | 4`
 * hovers as `1 | 2 | 3 | 4` instead of `y | 4`. Unions sort numerically when
 * every member is a number literal and lexically otherwise, tuples print
 * with their readonly prefix, and arrays print structurally, because the
 * tooltip must show the shape, never the name that hides it. Leaves print
 * their own structure through TypeScript's `InTypeAlias` format flag, which
 * spells an alias's definition instead of its name, so the checker's type
 * objects are only read, never modified.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Type} type - The type to render.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {boolean} preserveAlias - Keep alias names instead of expanding them.
 * @param {number} formatFlags - The TypeFormatFlags for leaf rendering.
 * @param {boolean} [isRoot] - True for the outer call, false inside recursion.
 * @param {Map<import('typescript').Type, string|undefined>} [seen] - The
 * ancestor types with the name the first visit saw, so a recursive alias
 * spells its name instead of expanding forever.
 * @returns {string} The expanded type string.
 * @example
 * expandedTypeString(ts, unionType, checker, false, 0);
 * // returns '1 | 2 | 3 | 4'
 */
import {isFunctionShape} from './isFunctionShape.js';
import {isReadonlyArrayType} from './isReadonlyArrayType.js';
import {postfixNeedsParens} from './postfixNeedsParens.js';
export function expandedTypeString(ts, type, typeChecker, preserveAlias, formatFlags, isRoot, seen) {
  if (!type) {
    return '';
  }
  const nested = isRoot === false;
  if (preserveAlias && nested && type.aliasSymbol !== undefined) {
    return typeChecker.typeToString(type, undefined, formatFlags);
  }
  // A recursive alias revisits the same type object, because Json reaches
  // itself as its own union member through Json[], so the first visit
  // records the name it saw and the revisit spells that name instead of
  // expanding until the stack overflows.
  /** @type {Map<import('typescript').Type, string|undefined>} */
  const visited = seen === undefined ? new Map() : seen;
  if (visited.has(type)) {
    const spelled = visited.get(type);
    if (spelled !== undefined) {
      return spelled;
    }
    return typeChecker.typeToString(type, undefined, formatFlags);
  }
  const aliasName = type.aliasSymbol === undefined ? undefined : type.aliasSymbol.name;
  const symbolName = type.symbol === undefined ? undefined : type.symbol.name;
  visited.set(type, aliasName === undefined ? symbolName : aliasName);
  // InTypeAlias spells the definition of the type it prints instead of
  // the alias name, which is exactly the stripping mode at this level.
  const leafFlags = preserveAlias ? formatFlags : formatFlags | ts.TypeFormatFlags.InTypeAlias;
  /**
   * Spells a nested type in the same mode with the shared cycle record.
   * @param {import('typescript').Type} inner - The nested type.
   * @returns {string} The spelled nested type.
   */
  const expand = (inner) => {
    return expandedTypeString(ts, inner, typeChecker, preserveAlias, formatFlags, false, visited);
  };
  let rendered;
  if (type.isUnion()) {
    // A function member keeps its parentheses, because `() => void | 1`
    // would read as a function returning `void | 1`.
    const members = type.types.map((member) => {
      const spelled = expand(member);
      return isFunctionShape(member) ? '(' + spelled + ')' : spelled;
    });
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
    const members = type.types.map(expand);
    rendered = members.join(' & ');
  } else if ((type.objectFlags & ts.ObjectFlags.Tuple) !== 0) {
    const prefix = type.target.readonly ? 'readonly ' : '';
    const elements = typeChecker.getTypeArguments(type);
    const renderedElements = elements.map(expand);
    rendered = prefix + '[' + renderedElements.join(', ') + ']';
  // Readonly comes first because isArrayType also matches readonly arrays,
  // which would otherwise lose the readonly prefix.
  } else if (typeChecker.isArrayType(type)) {
    // An expanded element is grouped before `[]`, because
    // `string | number[]` is a different type than an array of
    // `string | number`. An element spelled by name (a kept alias, or the
    // cycle that reaches itself like Json[]) is one word and stays bare.
    // Readonly arrays match isArrayType too, so the prefix is decided here.
    const [element] = type.typeArguments;
    const keptName = preserveAlias && element.aliasSymbol !== undefined;
    const named = keptName || visited.has(element);
    const spelled = expand(element);
    const grouped = !named && postfixNeedsParens(ts, element) ? '(' + spelled + ')' : spelled;
    const prefix = isReadonlyArrayType(ts, typeChecker, type) ? 'readonly ' : '';
    rendered = prefix + grouped + '[]';
  } else {
    rendered = typeChecker.typeToString(type, undefined, leafFlags);
  }
  visited.delete(type);
  return rendered;
}
