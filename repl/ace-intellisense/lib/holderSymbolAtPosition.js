/**
 * Resolves the generic holder named at the cursor, because some alias
 * targets never link back to their holder: a variadic spread of a generic
 * reference leaves the hovered type with neither alias nor symbol, so the
 * type-only lookup gives up and the alias would offer no input. The name
 * node itself still resolves to the holder symbol, which carries the
 * declaration with its parameters.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The file under the cursor.
 * @param {number} position - The cursor offset.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @returns {import('typescript').Symbol|undefined} The holder symbol, if the cursor names a generic holder.
 * @example
 * holderSymbolAtPosition(ts, sourceFile, tripleNameAt, checker); // returns the Triple alias symbol
 */
export function holderSymbolAtPosition(ts, sourceFile, position, checker) {
  const touch = (node) => node.getStart(sourceFile) <= position && position <= node.getEnd();
  const visit = (node) => {
    if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isClassDeclaration(node)) {
      const named = node.name !== undefined && touch(node.name);
      const parameters = node.typeParameters ?? [];
      if (named && parameters.length > 0) {
        return node;
      }
      return undefined;
    }
    return ts.forEachChild(node, visit);
  };
  const holder = visit(sourceFile);
  if (holder === undefined || holder.name === undefined) {
    return undefined;
  }
  return checker.getSymbolAtLocation(holder.name);
}
