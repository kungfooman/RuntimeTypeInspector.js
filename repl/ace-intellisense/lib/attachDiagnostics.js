import {annotationInfo} from './annotationInfo.js';
/**
 * @typedef {object} DiagnosticsOptions
 * @property {object} ts - The TypeScript compiler API.
 * @property {object} services - The language service that knows the file.
 * @property {string} fileName - The editor's file inside the service.
 * @property {Function} Range - The ACE range class, `ace.Range`.
 * @property {Function} [isEnabled] - Tells whether the file is code right now.
 */
/**
 * Keeps an ACE editor's problems on screen: every change asks the language
 * service for the file's diagnostics, underlines each span with a squiggle
 * and marks its row in the gutter. The session's own marker list is where
 * the squiggles live: a refresh removes the markers of the squiggle class
 * and nothing else, so ACE's own markers (selection, active line) stay.
 * While `isEnabled` says no, as for an editor showing JSON, nothing shows.
 * @param {object} editor - The ACE editor.
 * @param {DiagnosticsOptions} options - The service, file and range class.
 * @returns {{update: Function}} Refreshes the problems on demand.
 * @example
 * attachDiagnostics(editor, {ts, services, fileName: 'input.js', Range: ace.Range});
 * // `const wrong: number = 'one';` gets a squiggle and a gutter error
 */
export function attachDiagnostics(editor, options) {
  const {ts, services, fileName, Range, isEnabled} = options;
  const squiggle = 'ace_error-squiggle';
  const update = () => {
    const {session} = editor;
    Object.values(session.getMarkers(false)).forEach((marker) => {
      if (marker.clazz === squiggle) {
        session.removeMarker(marker.id);
      }
    });
    if (isEnabled !== undefined && isEnabled() === false) {
      session.setAnnotations([]);
      return;
    }
    const diagnostics = [
      ...services.getSemanticDiagnostics(fileName),
      ...services.getSyntacticDiagnostics(fileName),
    ];
    const document = session.getDocument();
    const indexToPosition = (offset) => document.indexToPosition(offset, 0);
    const {annotations, spans} = annotationInfo(ts, diagnostics, indexToPosition);
    spans.forEach((span) => {
      const range = new Range(span.startRow, span.startColumn, span.endRow, span.endColumn);
      session.addMarker(range, squiggle, 'text');
    });
    session.setAnnotations(annotations);
  };
  editor.on('change', update);
  update();
  return {update};
}
