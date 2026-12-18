/**
 * Lists which view parameters a written type node mentions, by symbol,
 * because a box only needs the enclosing inputs it actually uses, and a
 * name that merely looks like a parameter (a mapped key, an inner
 * template) is a different declaration that must not count.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Node} node - The written type node.
 * @param {Array<{symbol: import('typescript').Symbol|undefined}>} params - The view parameters.
 * @returns {Array<number>} The indices of the mentioned parameters, ascending.
 * @example
 * // input: type Greet<Name extends string, Other> = `hello ${Name}`;
 * scopeParamsIn(ts, checker, templateNode, greetParams); // returns [0]
 */
export function scopeParamsIn(ts, checker, node, params) {
  const found = new Set();
  /** @param {import('typescript').Node} current - The node to search below. */
  const walk = (current) => {
    if (ts.isTypeReferenceNode(current) && ts.isIdentifier(current.typeName)) {
      const symbol = checker.getSymbolAtLocation(current.typeName);
      const index = params.findIndex((param) => {
        return param.symbol !== undefined && param.symbol === symbol;
      });
      if (index !== -1) {
        found.add(index);
      }
    }
    ts.forEachChild(current, walk);
  };
  walk(node);
  return [...found].sort((left, right) => left - right);
}
