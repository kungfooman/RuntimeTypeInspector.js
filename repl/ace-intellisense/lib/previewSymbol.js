/**
 * Prefers the viewed alias for the declaration preview, because digging
 * `PartialTodo` in `type PartialTodo = Partial<Todo>` specializes Partial's
 * inputs behind the user's own alias, so the preview must show the line
 * the user clicked with its Reveal jump instead of the lib declaration of
 * Partial. Holders that declare their own parameters keep their own
 * preview, so only a look-through alias with no parameters of its own
 * redirects, and anything that is not an alias keeps the holder too.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Symbol|undefined} viewed - The symbol named at the cursor, if any.
 * @param {import('typescript').Symbol|undefined} holder - The generic holder behind the view.
 * @returns {import('typescript').Symbol|undefined} The viewed alias for look-throughs, else the holder.
 * @example
 * previewSymbol(ts, partialTodo, partial); // returns partialTodo
 * @example
 * previewSymbol(ts, undefined, partial); // returns partial
 */
export function previewSymbol(ts, viewed, holder) {
  const declarations = viewed === undefined ? undefined : viewed.getDeclarations();
  const missing = declarations === undefined || declarations.length === 0;
  const decl = missing ? undefined : declarations[0];
  const plain = decl !== undefined && (ts.isTypeAliasDeclaration(decl) || ts.isInterfaceDeclaration(decl) || ts.isClassDeclaration(decl)) && decl.typeParameters === undefined;
  if (plain) {
    return viewed;
  }
  return holder;
}
