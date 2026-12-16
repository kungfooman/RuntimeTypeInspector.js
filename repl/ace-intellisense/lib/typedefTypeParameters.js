/**
 * Reads the declared type parameters behind a typedef, because TypeScript
 * spells them on the alias itself while JSDoc spells them on the sibling
 * template tag: `type Box<T> = T` keeps `T` on the declaration, while
 * `@template T` plus `@typedef {T} Box` keeps `T` on the template tag next
 * to the typedef. Callers need one list for both spellings, so only a real
 * typedef resolves and anything else stays undefined.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Node|undefined} declaration - The typedef declaration, if any.
 * @returns {Array<import('typescript').TypeParameterDeclaration>|undefined} The parameters, empty when plain.
 * @example
 * typedefTypeParameters(ts, boxAlias); // returns [T]
 */
export function typedefTypeParameters(ts, declaration) {
  if (declaration === undefined) {
    return undefined;
  }
  if (ts.isTypeAliasDeclaration(declaration)) {
    const params = declaration.typeParameters;
    if (params === undefined) {
      return [];
    }
    return [...params];
  }
  if (ts.isJSDocTypedefTag(declaration)) {
    const parent = declaration.parent;
    const tags = parent === undefined ? undefined : parent.tags;
    if (tags !== undefined) {
      const template = tags.find((tag) => ts.isJSDocTemplateTag(tag));
      if (template !== undefined) {
        const params = template.typeParameters;
        if (params !== undefined) {
          return [...params];
        }
      }
    }
    return [];
  }
  return undefined;
}
