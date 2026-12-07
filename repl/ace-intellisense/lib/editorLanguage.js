/**
 * Picks the editor language for a demo file, because TypeScript demos need
 * the stock TypeScript ACE mode plus an `example.ts` service file while
 * plain JavaScript demos keep the vendored JavaScript mode and `example.js`.
 * @param {string} codeFile - The resolved demo path the editor fetches.
 * @returns {{exampleFile: string, aceMode: string}} The service file and mode.
 * @example
 * editorLanguage('code/code-03.ts');
 * // returns {exampleFile: 'example.ts', aceMode: 'ace/mode/typescript'}
 */
export function editorLanguage(codeFile) {
  if (codeFile.endsWith('.ts')) {
    return {exampleFile: 'example.ts', aceMode: 'ace/mode/typescript'};
  }
  return {exampleFile: 'example.js', aceMode: 'ace/mode/javascript'};
}
