/**
 * Resolves the `code` query value to a fetchable path, because demo files
 * live in `code/` while shared links still pass bare names like `code-00.js`.
 * @param {string|null} codeParam - The raw `code` query value, if any.
 * @returns {string} The path to fetch, defaulting to the tour file.
 * @example
 * resolveCodePath('code-00.ts'); // returns 'code/code-00.ts'
 */
export function resolveCodePath(codeParam) {
  if (!codeParam) {
    return 'code/code-02.ts';
  }
  if (codeParam.includes('/')) {
    return codeParam;
  }
  return 'code/' + codeParam;
}
