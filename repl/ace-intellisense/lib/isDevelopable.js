/**
 * Decides from the written syntax whether developing a type in place shows
 * something new, because the answer is structural: a reference to an alias
 * or a type computation (indexed access, keyof, conditional, mapped,
 * typeof) evaluates to a different shape, while keywords, literals,
 * interface and class names and type parameters develop to themselves. A
 * container (tuple, object literal, union, array, template, function) is
 * developable exactly when something written inside it is, so
 * `[Title, 1]` develops while `{completed: boolean}` does not. A computation
 * the checker keeps deferred, like a conditional over an unbound parameter,
 * evaluates to itself and stays put.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Node} node - The written type node.
 * @returns {boolean} True when developing changes what is shown.
 * @example
 * // input: type Title = string; type Side = [Title, 1] | {done: boolean};
 * isDevelopable(ts, checker, titleTupleNode); // returns true
 * @example
 * isDevelopable(ts, checker, doneObjectNode); // returns false
 */
export function isDevelopable(ts, checker, node) {
  if (ts.isTypeReferenceNode(node)) {
    let target = checker.getSymbolAtLocation(node.typeName);
    if (target !== undefined && (target.flags & ts.SymbolFlags.Alias) !== 0) {
      target = checker.getAliasedSymbol(target);
    }
    if (target !== undefined && (target.flags & ts.SymbolFlags.TypeAlias) !== 0) {
      return true;
    }
  }
  const keyof = ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.KeyOfKeyword;
  const computed = (
    keyof ||
    ts.isIndexedAccessTypeNode(node) ||
    ts.isConditionalTypeNode(node) ||
    ts.isMappedTypeNode(node) ||
    ts.isTypeQueryNode(node)
  );
  if (computed) {
    const evaluated = checker.getTypeFromTypeNode(node);
    const {Conditional, IndexedAccess, Index} = ts.TypeFlags;
    const deferredFlags = Conditional | IndexedAccess | Index;
    return (evaluated.flags & deferredFlags) === 0;
  }
  let inner = false;
  ts.forEachChild(node, (child) => {
    if (inner === false && isDevelopable(ts, checker, child)) {
      inner = true;
    }
  });
  return inner;
}
