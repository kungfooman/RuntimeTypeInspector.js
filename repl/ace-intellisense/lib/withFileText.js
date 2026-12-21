// Counts the swaps, so every swapped text gets a version the service has
// never seen and cannot answer from a stale parse.
let swapCount = 0;
/**
 * Lets a language service answer questions about a text the editor does
 * not hold yet, then puts the editor's text back. The swapped text gets a
 * fresh version and the original version returns afterwards, even when
 * the callback throws, so the next question sees the editor again.
 * @param {Object<string, string>} files - The live file texts by name.
 * @param {Object<string, string>} versions - The live file versions by name.
 * @param {string} fileName - The file to swap.
 * @param {string} text - The text the service sees during the callback.
 * @param {Function} callback - Asks the service, its result is returned.
 * @returns {*} What the callback returned.
 * @example
 * withFileText(files, versions, 'input.js', 'const a = 1;', () => files['input.js']);
 * // returns 'const a = 1;' and files['input.js'] holds the old text again
 */
export function withFileText(files, versions, fileName, text, callback) {
  const savedText = files[fileName];
  const savedVersion = versions[fileName];
  swapCount++;
  files[fileName] = text;
  versions[fileName] = 'swap' + swapCount;
  try {
    return callback();
  } finally {
    files[fileName] = savedText;
    versions[fileName] = savedVersion;
  }
}
