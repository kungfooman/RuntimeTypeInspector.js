/**
 * Detects a readonly array type through the type reference target, because
 * `checker.typeToString` would otherwise print the alias instead of the
 * structural `readonly T[]` the tooltip promises to show.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {import('typescript').Type} type - The type under inspection.
 * @returns {boolean} True when the type is a readonly array.
 * @example
 * isReadonlyArrayType(ts, checker, stringArray); // returns false
 */
const checkerCache = new WeakMap();
export function isReadonlyArrayType(ts, typeChecker, type) {
  if (!checkerCache.has(typeChecker)) {
    const symbol = typeChecker.resolveName('ReadonlyArray', undefined, ts.SymbolFlags.Type, false);
    const declared = symbol === undefined ? undefined : typeChecker.getDeclaredTypeOfSymbol(symbol);
    checkerCache.set(typeChecker, declared);
  }
  const readonlyArray = checkerCache.get(typeChecker);
  return readonlyArray !== undefined && (type.objectFlags & ts.ObjectFlags.Reference) !== 0 && type.target === readonlyArray;
}
