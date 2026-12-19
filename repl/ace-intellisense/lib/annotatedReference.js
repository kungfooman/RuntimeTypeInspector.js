/**
 * Finds the written type reference a declaration is annotated with, so
 * digging the variable opens the same view as digging its annotation.
 * Without it the variable dig started from the evaluated type alone:
 * `const partial: PartialTodo` evaluates to `Partial<Todo>`, which names
 * only the generic lib alias, and the dig opened an abstract `Partial<T>`
 * with a blank input, losing both `Todo` and the name the user wrote.
 * Works for TypeScript annotations and JSDoc `@type` tags alike. Two
 * guards keep other views intact:
 * - The shown type must still be the annotation's type, so a use site
 *   narrowed by control flow (`const caption: Maybe = "a"` reads `string`
 *   below) keeps its narrowed view.
 * - A rejected annotation (the checker's fallback any, which is not its own
 *   any type) has nothing to dig and stays with the value-type view.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Symbol|undefined} symbol - The dug symbol.
 * @param {import('typescript').Type|undefined} shown - The type shown at the cursor.
 * @returns {import('typescript').TypeReferenceNode|undefined} The annotation reference, or undefined.
 * @example
 * // input: type PartialTodo = Partial<Todo>; const partial: PartialTodo = {};
 * annotatedReference(ts, checker, partialSymbol, partialType); // returns the PartialTodo reference node
 * @example
 * // input: type Maybe = string | null; const caption: Maybe = "a"; caption;
 * annotatedReference(ts, checker, captionSymbol, narrowedStringType); // returns undefined
 */
export function annotatedReference(ts, checker, symbol, shown) {
  const declaration = symbol === undefined ? undefined : symbol.valueDeclaration;
  if (declaration === undefined || shown === undefined) {
    return undefined;
  }
  const annotation = ts.getEffectiveTypeAnnotationNode(declaration);
  if (annotation === undefined || !ts.isTypeReferenceNode(annotation)) {
    return undefined;
  }
  const fallbackAny = (shown.flags & ts.TypeFlags.Any) !== 0 && shown !== checker.getAnyType();
  if (fallbackAny) {
    return undefined;
  }
  if (checker.getTypeFromTypeNode(annotation) !== shown) {
    return undefined;
  }
  return annotation;
}
