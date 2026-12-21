/**
 * Orders and collapses union members the way TypeScript displays them,
 * ported step by step from its internal `formatUnionTypes` because no
 * public call exposes it: a run of `false, true` becomes `boolean`, a
 * complete run of one enum's members becomes the enum, and `null` then
 * `undefined` move to the end. The enum is found through the member's
 * declaration, since the symbol's parent link is not public API.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {ReadonlyArray<import('typescript').Type>} members - The union members in checker order.
 * @returns {Array<import('typescript').Type>} The members to display.
 * @example
 * // input: type Maybe = number | undefined | boolean;
 * unionDisplayMembers(ts, checker, maybeType.types); // returns [number, boolean, undefined]
 */
export function unionDisplayMembers(ts, checker, members) {
  /** @type {Array<import('typescript').Type>} */
  const result = [];
  let seenFlags = 0;
  for (let index = 0; index < members.length; index++) {
    const member = members[index];
    seenFlags |= member.flags;
    if ((member.flags & ts.TypeFlags.Nullable) !== 0) {
      continue;
    }
    let base;
    if ((member.flags & ts.TypeFlags.BooleanLiteral) !== 0) {
      base = checker.getBooleanType();
    } else if ((member.flags & ts.TypeFlags.EnumLiteral) !== 0) {
      const declaration = member.symbol === undefined ? undefined : member.symbol.valueDeclaration;
      const isEnumMember = declaration !== undefined && ts.isEnumMember(declaration);
      const owner = isEnumMember ? declaration.parent : undefined;
      const enumSymbol = owner === undefined ? undefined : checker.getSymbolAtLocation(owner.name);
      base = enumSymbol === undefined ? undefined : checker.getDeclaredTypeOfSymbol(enumSymbol);
    }
    if (base !== undefined && base.isUnion()) {
      const count = base.types.length;
      const last = members[index + count - 1];
      if (last !== undefined && last === base.types[count - 1]) {
        result.push(base);
        index += count - 1;
        continue;
      }
    }
    result.push(member);
  }
  if ((seenFlags & ts.TypeFlags.Null) !== 0) {
    result.push(checker.getNullType());
  }
  if ((seenFlags & ts.TypeFlags.Undefined) !== 0) {
    result.push(checker.getUndefinedType());
  }
  return result;
}
