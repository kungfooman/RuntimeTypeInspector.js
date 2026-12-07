/**
 * Fetches the real lib files sitting next to the compiler, so the editor
 * typechecks against actual lib definitions instead of the empty stubs the
 * early prototypes shipped, which widened every lib type to anything.
 * @param {function(string): Promise<{text: function(): Promise<string>}>} fetchFunction - The fetch implementation.
 * @param {string} baseUrl - The compiler directory with a trailing slash.
 * @param {Array<string>} fileNames - The lib files to load.
 * @returns {Promise<Object<string, string>>} The lib contents by file name.
 * @example
 * await fetchRealLibFiles(async () => ({text: async () => ''}), '', ['a']);
 * // returns {a: ''}
 */
export async function fetchRealLibFiles(fetchFunction, baseUrl, fileNames) {
  const pairs = await Promise.all(fileNames.map(file =>
    fetchFunction(baseUrl + file)
      .then(response => response.text())
      .then(text => [file, text])
  ));
  return Object.fromEntries(pairs);
}
