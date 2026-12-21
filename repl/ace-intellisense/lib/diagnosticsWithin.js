/**
 * @typedef {object} PlacedProblem
 * @property {number} code - The TypeScript diagnostic code, like 2456.
 * @property {string} message - The flattened diagnostic message.
 */
/**
 * Picks the diagnostics that start inside any of the given nodes, because
 * a rejected annotation is explained by the checker's own words on the
 * annotation or on the declaration it names: TS2304 sits inside a written
 * `Missing`, while TS2456 sits on the typedef's name, far from the variable
 * the user clicked. Each diagnostic is reported once, even when the nodes
 * overlap.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {ReadonlyArray<import('typescript').Diagnostic>} diagnostics - The candidate diagnostics.
 * @param {ReadonlyArray<import('typescript').Node>} nodes - The nodes to search.
 * @returns {Array<PlacedProblem>} The code and message of every diagnostic inside a node.
 * @example
 * // input: const missing: Missing = {a: 1};
 * diagnosticsWithin(ts, program.getSemanticDiagnostics(sourceFile), [annotation]);
 * // returns [{code: 2304, message: "Cannot find name 'Missing'."}]
 */
export function diagnosticsWithin(ts, diagnostics, nodes) {
  return diagnostics.filter((diagnostic) => {
    const {file, start} = diagnostic;
    if (file === undefined || start === undefined) {
      return false;
    }
    return nodes.some((node) => {
      const inFile = node.getSourceFile() === file;
      return inFile && start >= node.getStart() && start < node.getEnd();
    });
  }).map((diagnostic) => {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
    return {code: diagnostic.code, message};
  });
}
