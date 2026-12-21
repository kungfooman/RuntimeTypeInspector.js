import {createFakeAce} from '../editorDig.spec.js';
import {specService} from '../spec-program.js';
import {attachDiagnostics} from './attachDiagnostics.js';
/**
 * Builds a fake ACE editor whose session records markers by id and the
 * gutter annotations it was given last.
 * @param {string} src - The editor text.
 * @returns {{editor: object, markers: Map, gutter: {annotations: Array}}} The editor and records.
 */
function recordingEditor(src) {
  const ace = createFakeAce();
  const editor = ace.edit();
  editor.setValue(src);
  const markers = new Map();
  const gutter = {annotations: []};
  let nextId = 1;
  editor.session.addMarker = (range, className) => {
    const id = nextId++;
    markers.set(id, className);
    return id;
  };
  editor.session.removeMarker = (id) => {
    markers.delete(id);
  };
  // Like ACE, the marker list maps each id to a marker carrying its id and
  // its class as `clazz`.
  editor.session.getMarkers = () => {
    const entries = [...markers].map(([id, clazz]) => [id, {id, clazz}]);
    return Object.fromEntries(entries);
  };
  editor.session.setAnnotations = (annotations) => {
    gutter.annotations = annotations;
  };
  return {editor, markers, gutter, Range: ace.Range};
}
// We want: a type error to get one squiggle and one gutter error, because
// that is how the editor shows a problem without hovering.
function testErrorGetsSquiggleAndGutter() {
  const src = 'const wrong: number = "one";';
  const {editor, markers, gutter, Range} = recordingEditor(src);
  const {ts, services} = specService(src, 'code.ts');
  attachDiagnostics(editor, {ts, services, fileName: 'code.ts', Range});
  const classes = [...markers.values()];
  return (
    classes.join(',') === 'ace_error-squiggle' &&
    gutter.annotations.length === 1 &&
    gutter.annotations[0].type === 'error'
  );
}
// We want: a refresh to remove only the squiggles it added itself, because
// ACE keeps its selection and active line as markers in the same session.
function testRefreshKeepsForeignMarkers() {
  const src = 'const wrong: number = "one";';
  const {editor, markers, Range} = recordingEditor(src);
  const foreignId = editor.session.addMarker({}, 'ace_active-line');
  const {ts, services} = specService(src, 'code.ts');
  const {update} = attachDiagnostics(editor, {ts, services, fileName: 'code.ts', Range});
  update();
  const classes = [...markers.values()].sort();
  return (
    markers.has(foreignId) &&
    classes.join(',') === 'ace_active-line,ace_error-squiggle'
  );
}
// We want: a disabled editor to show no problems at all, because JSON in an
// editor read as JavaScript is full of syntax errors that mean nothing.
function testDisabledShowsNothing() {
  const src = '{"key": [1, 2]}';
  const {editor, markers, gutter, Range} = recordingEditor(src);
  const {ts, services} = specService(src, 'code.js');
  const options = {ts, services, fileName: 'code.js', Range, isEnabled: () => false};
  attachDiagnostics(editor, options);
  return markers.size === 0 && gutter.annotations.length === 0;
}
const tests = [
  testErrorGetsSquiggleAndGutter,
  testRefreshKeepsForeignMarkers,
  testDisabledShowsNothing,
];
export {tests};
