/**
 * Reads the written constraint of a type parameter in either spelling,
 * because TypeScript keeps `extends string` on the parameter node while
 * JSDoc keeps `{string}` on the template tag, where TypeScript's effective
 * lookup returns it still wrapped in its JSDoc braces. Callers box and
 * evaluate the type itself, so the wrapper comes off here.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeParameterDeclaration} param - The declared parameter.
 * @returns {import('typescript').TypeNode|undefined} The constraint type node, if any.
 * @example
 * // input: type Capped<Item extends string> = [Item];
 * effectiveConstraintNode(ts, itemParam).getText(); // returns 'string'
 * @example
 * // input: @template {string} Item, @typedef {[Item]} Capped
 * effectiveConstraintNode(ts, itemParam).getText(); // returns 'string', not '{string}'
 */
export function effectiveConstraintNode(ts, param) {
  const constraint = ts.getEffectiveConstraintOfTypeParameter(param);
  if (constraint !== undefined && ts.isJSDocTypeExpression(constraint)) {
    return constraint.type;
  }
  return constraint;
}
