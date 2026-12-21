import {completionsAtOffset} from './completionsAtOffset.js';
import {rowColumnToOffset} from './rowColumnToOffset.js';
/**
 * @typedef {object} CompletionsOptions
 * @property {object} ts - The TypeScript compiler API.
 * @property {object} services - The language service that knows the file.
 * @property {string} fileName - The editor's file inside the service.
 * @property {Object<string, string>} files - The live file texts by name.
 * @property {Function} [isEnabled] - Tells whether the file is code right now.
 */
/**
 * Lets an ACE editor complete from the language service, on Ctrl+Space and
 * live while typing, replacing ACE's word list with the checker's names.
 * ACE needs its `ext-language_tools` extension loaded for the options to
 * exist. While `isEnabled` says no, the list stays empty.
 * @param {object} editor - The ACE editor.
 * @param {CompletionsOptions} options - The service and file.
 * @returns {{getCompletions: Function}} The completer ACE calls.
 * @example
 * attachCompletions(editor, {ts, services, fileName: 'input.js', files});
 * // typing `document.` lists the members of Document
 */
export function attachCompletions(editor, options) {
  const {ts, services, fileName, files, isEnabled} = options;
  const getCompletions = (aceEditor, session, pos, prefix, callback) => {
    if (isEnabled !== undefined && isEnabled() === false) {
      callback(null, []);
      return;
    }
    try {
      const tsPos = rowColumnToOffset(files[fileName], pos.row, pos.column);
      callback(null, completionsAtOffset(services, ts, fileName, tsPos, prefix));
    } catch (error) {
      console.error(error);
      callback(null, []);
    }
  };
  editor.setOptions({
    enableBasicAutocompletion: true,
    enableLiveAutocompletion: true,
  });
  editor.completers = [{getCompletions}];
  return {getCompletions};
}
