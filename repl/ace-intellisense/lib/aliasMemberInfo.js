/**
 * @typedef {object} AliasMember
 * @property {string} text - The written member text.
 * @property {import('typescript').Type} type - The evaluated member.
 * @property {import('typescript').TypeNode} node - The written member syntax.
 */
/**
 * @typedef {object} AliasMemberInfo
 * @property {import('typescript').Symbol} symbol - The alias handle.
 * @property {import('typescript').TypeNode} node - The written union or intersection.
 * @property {Array<AliasMember>} members - One entry per written member.
 */
/**
 * Describes the written members behind a union or intersection alias,
 * because digging `z` in `type z = y | 4` should box `y` and `4` instead
 * of flattening everything to literals: the written names are what the
 * user can name, so they are what the sidebar must link. JSDoc typedefs
 * wrap the same union one level deeper in the type expression, so both
 * spellings read through one helper. Mapped and plain aliases offer no
 * members and stay on their existing paths.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Type|undefined} type - The hovered type, if any.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @returns {AliasMemberInfo|undefined} The alias members, if the type aliases a union.
 * @example
 * aliasMemberInfo(ts, zType, checker); // returns y and 4 with their types
 */
import {typedefWrittenType} from './typedefWrittenType.js';
export function aliasMemberInfo(ts, type, checker) {
  if (type === undefined) {
    return undefined;
  }
  const alias = type.aliasSymbol;
  if (alias === undefined) {
    return undefined;
  }
  const declarations = alias.getDeclarations();
  const missing = declarations === undefined || declarations.length === 0;
  const decl = missing ? undefined : declarations[0];
  const written = typedefWrittenType(ts, decl);
  if (written === undefined) {
    return undefined;
  }
  let aliased = written;
  while (ts.isParenthesizedTypeNode(aliased)) {
    aliased = aliased.type;
  }
  if (ts.isUnionTypeNode(aliased) === false && ts.isIntersectionTypeNode(aliased) === false) {
    return undefined;
  }
  const members = aliased.types.map((member) => {
    return {text: member.getText(), type: checker.getTypeFromTypeNode(member), node: member};
  });
  return {symbol: alias, node: aliased, members};
}
