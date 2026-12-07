/**
 * Maps language service diagnostics to ACE gutter annotations plus plain
 * hover spans, because markers need ACE ranges while the hover lookup only
 * needs row and column comparisons the wiring builds ranges from.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {Array<import('typescript').Diagnostic>} diagnostics - The service diagnostics.
 * @param {function(number, number): {row: number, column: number}} indexToPosition - The offset mapper.
 * @returns {{annotations: Array<object>, spans: Array<object>}} The gutter and hover data.
 * @example
 * annotationInfo(ts, [], (start) => ({row: 0, column: start}));
 * // returns {annotations: [], spans: []}
 */
export function annotationInfo(ts, diagnostics, indexToPosition) {
  const annotations = [];
  const spans = [];
  diagnostics.forEach(diag => {
    const start = indexToPosition(diag.start, 0);
    const end = indexToPosition(diag.start + (diag.length || 1), 0);
    const text = ts.flattenDiagnosticMessageText(diag.messageText, '\n');
    const isError = diag.category === ts.DiagnosticCategory.Error;
    annotations.push({row: start.row, column: start.column, text, type: isError ? 'error' : 'warning'});
    spans.push({startRow: start.row, startColumn: start.column, endRow: end.row, endColumn: end.column, text});
  });
  return {annotations, spans};
}
