/**
 * @typedef {object} OffsetProblem
 * @property {number} code - The TypeScript diagnostic code, like 2322.
 * @property {string} message - The flattened diagnostic message.
 * @property {number} start - The offset where the diagnostic starts.
 * @property {number} length - The length of the diagnostic span.
 */
/**
 * Picks the diagnostics whose span covers an offset, because the hover card
 * explains the squiggle under the mouse in the same place as the type. A
 * diagnostic of length zero still covers the one offset it starts at, so a
 * missing token at the end of a line stays explainable.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {ReadonlyArray<import('typescript').Diagnostic>} diagnostics - The candidate diagnostics.
 * @param {number} offset - The character offset under the mouse.
 * @returns {Array<OffsetProblem>} Every covering diagnostic, in the given order.
 * @example
 * // input: const count: number = "one";
 * problemsAtOffset(ts, services.getSemanticDiagnostics('code.ts'), 7);
 * // returns [{code: 2322, message: "Type 'string' is not assignable to type 'number'.", start: 6, length: 5}]
 */
export function problemsAtOffset(ts, diagnostics, offset) {
  return diagnostics.filter((diagnostic) => {
    const {start, length} = diagnostic;
    if (start === undefined || length === undefined) {
      return false;
    }
    const end = start + Math.max(length, 1);
    return offset >= start && offset < end;
  }).map((diagnostic) => {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
    const {code, start, length} = diagnostic;
    return {code, message, start, length};
  });
}
