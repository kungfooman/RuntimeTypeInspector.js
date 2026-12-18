/**
 * Reads the declared type parameters behind a typedef, because TypeScript
 * spells them on the alias itself while JSDoc spells them on the template
 * tags of the typedef's comment, possibly split over several tags
 * (`@template A` then `@template B`). TypeScript's own
 * `getEffectiveTypeParameterDeclarations` already reads both spellings the
 * way the checker does, so this helper only decides which declarations
 * count: a real typedef resolves, anything else (an interface, a class)
 * stays undefined so its callers keep their own declaration path.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Node|undefined} declaration - The typedef declaration, if any.
 * @returns {Array<import('typescript').TypeParameterDeclaration>|undefined} The parameters, empty when plain.
 * @example
 * typedefTypeParameters(ts, boxAlias); // returns [T]
 * @example
 * // input: @template A, @template B, @typedef {[B, A]} Flip
 * typedefTypeParameters(ts, flipTypedef); // returns [A, B]
 */
export function typedefTypeParameters(ts, declaration) {
  if (declaration === undefined) {
    return undefined;
  }
  if (ts.isTypeAliasDeclaration(declaration) || ts.isJSDocTypedefTag(declaration)) {
    return [...ts.getEffectiveTypeParameterDeclarations(declaration)];
  }
  return undefined;
}
