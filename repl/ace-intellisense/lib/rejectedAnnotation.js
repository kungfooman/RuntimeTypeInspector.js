/**
 * @typedef {object} RejectedAnnotation
 * @property {import('typescript').TypeNode} annotation - The written annotation (TS syntax or JSDoc `@type`).
 * @property {import('typescript').Type} inferred - The type the declaration would infer without the annotation.
 * @property {import('typescript').Symbol|undefined} target - The declared symbol the annotation names, if any.
 */
/**
 * Finds a declaration whose written annotation the checker rejected, so the
 * dig can show the type the value really has instead of a dead `any`. The
 * checker falls back to its error type when an annotation cannot resolve:
 * a JSDoc typedef that recurses through an array (TS2456, which TypeScript
 * files accept), or a name that does not exist (TS2304). That fallback
 * reads as `any` but is not the checker's own `any` type, while every
 * `any` the user wrote (`@type {any}`, an alias of `any`, `JSON.parse`)
 * is, so the identity test tells a broken annotation from a deliberate one.
 * Only a declaration with an initializer answers, because only then is
 * there a value to infer from. The inferred type follows TypeScript's own
 * rule for an unannotated declaration: a `const` keeps its literal
 * (`const size = 4` is `4`), every other declaration widens it to the
 * base type (`let size = 4` and a parameter default are `number`). A
 * name the annotation fails to resolve has no declaration to preview, so
 * the target stays undefined and the caller keeps the clicked symbol.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Symbol|undefined} symbol - The dug symbol.
 * @returns {RejectedAnnotation|undefined} The annotation, the inferred type and the named target, or undefined.
 * @example
 * // input: /** @typedef {string | Json[]} Json *\/ /** @type {Json} *\/ const json = ["a"];
 * rejectedAnnotation(ts, checker, jsonSymbol);
 * // returns {annotation: <Json>, inferred: string[], target: <Json typedef>}
 * @example
 * // input: /** @type {any} *\/ const loose = 1;
 * rejectedAnnotation(ts, checker, looseSymbol); // returns undefined
 */
export function rejectedAnnotation(ts, checker, symbol) {
  const declaration = symbol === undefined ? undefined : symbol.valueDeclaration;
  if (declaration === undefined) {
    return undefined;
  }
  const initialized = (
    ts.isVariableDeclaration(declaration) ||
    ts.isPropertyDeclaration(declaration) ||
    ts.isParameter(declaration)
  );
  if (!initialized || declaration.initializer === undefined) {
    return undefined;
  }
  const annotation = ts.getEffectiveTypeAnnotationNode(declaration);
  if (annotation === undefined) {
    return undefined;
  }
  const declared = checker.getTypeOfSymbol(symbol);
  const anyFlagged = (declared.flags & ts.TypeFlags.Any) !== 0;
  const fallbackAny = anyFlagged && declared !== checker.getAnyType();
  if (!fallbackAny) {
    return undefined;
  }
  const written = checker.getTypeAtLocation(declaration.initializer);
  const constant = (ts.getCombinedNodeFlags(declaration) & ts.NodeFlags.Const) !== 0;
  const inferred = constant ? written : checker.getBaseTypeOfLiteralType(written);
  let target;
  if (ts.isTypeReferenceNode(annotation)) {
    const named = checker.getSymbolAtLocation(annotation.typeName);
    const declarations = named === undefined ? [] : named.getDeclarations() ?? [];
    target = declarations.length > 0 ? named : undefined;
  }
  return {annotation, inferred, target};
}
