import {docCommentTemplate} from './docCommentTemplate.js';
import {docCommentTrigger} from './docCommentTrigger.js';
import {withFileText} from './withFileText.js';
/**
 * @typedef {object} DocCommentsOptions
 * @property {object} ts - The TypeScript compiler API.
 * @property {object} services - The language service that knows the file.
 * @property {string} fileName - The editor's file inside the service.
 * @property {Object<string, string>} files - The live file texts by name.
 * @property {Object<string, string>} versions - The live file versions by name.
 * @property {Function} [isEnabled] - Tells whether the file is code right now.
 */
/**
 * Makes Enter after a lone `/**` above a function write the whole doc
 * comment, typed by the checker, and put the caret on the description
 * line. Anywhere else, or while `isEnabled` says no, the command declines
 * and ACE inserts the plain line break.
 * @param {object} editor - The ACE editor.
 * @param {DocCommentsOptions} options - The service and file.
 * @returns {{exec: Function}} The command ACE runs on Enter.
 * @example
 * attachDocComments(editor, {ts, services, fileName: 'input.js', files, versions});
 * // typing the opener above `function add(a = 0, b)` and Enter writes
 * // `@param {number} [a]`, `@param {number} b` and `@returns {number}`
 */
export function attachDocComments(editor, options) {
  const {ts, services, fileName, files, versions, isEnabled} = options;
  const exec = (aceEditor) => {
    if (isEnabled !== undefined && isEnabled() === false) {
      return false;
    }
    const text = aceEditor.getValue();
    const doc = aceEditor.session.getDocument();
    const cursor = aceEditor.selection.getCursor();
    const span = docCommentTrigger(text, doc.positionToIndex(cursor, 0));
    if (span === undefined) {
      return false;
    }
    const stripped = text.slice(0, span.start) + text.slice(span.end);
    let comment;
    try {
      comment = withFileText(files, versions, fileName, stripped, () => {
        return docCommentTemplate(ts, services, files, versions, fileName, span.start);
      });
    } catch (error) {
      console.error(error);
      return false;
    }
    if (comment === undefined) {
      return false;
    }
    const start = doc.indexToPosition(span.start, 0);
    const end = doc.indexToPosition(span.end, 0);
    aceEditor.session.replace({start, end}, comment.newText);
    const caret = doc.indexToPosition(span.start + comment.caretOffset, 0);
    aceEditor.selection.moveTo(caret.row, caret.column);
    return true;
  };
  editor.commands.addCommand({
    name: 'docComment',
    bindKey: {win: 'Enter', mac: 'Enter'},
    exec,
  });
  return {exec};
}
