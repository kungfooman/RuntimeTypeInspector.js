/**
 * Reads the written type behind a typedef, because TypeScript keeps it on
 * the alias itself while JSDoc keeps it inside the type expression:
 * `type X = Box<6>` spells `Box<6>` as the declaration type, while
 * `@typedef {Box<6>} X` spells it as the expression inner type. Callers
 * need one node for both spellings, so only a real typedef resolves.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Node|undefined} declaration - The typedef declaration, if any.
 * @returns {import('typescript').TypeNode|undefined} The written type, if the declaration is a typedef.
 * @example
 * typedefWrittenType(ts, xAlias); // returns the Box<6> reference node
 */
export function typedefWrittenType(ts, declaration) {
  if (declaration === undefined) {
    return undefined;
  }
  if (ts.isTypeAliasDeclaration(declaration)) {
    return declaration.type;
  }
  if (ts.isJSDocTypedefTag(declaration)) {
    const expression = declaration.typeExpression;
    if (expression !== undefined && expression.type !== undefined) {
      return expression.type;
    }
    return undefined;
  }
  return undefined;
}
