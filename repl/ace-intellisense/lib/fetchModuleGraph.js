/**
 * Fetches an ES module and every module it imports by relative path, the
 * whole graph, so a language service can type the imports of an editor the
 * way the browser will run them. Files are keyed by their URL path, which
 * keeps relative imports between them resolvable in a virtual file system.
 * Bare specifiers (packages, node built-ins) are left out, like any import
 * the service cannot resolve.
 * @param {object} ts - The TypeScript compiler API, used to read imports.
 * @param {function(string): Promise<{text: function(): Promise<string>}>} fetchFunction - The fetch implementation.
 * @param {string} entryUrl - The absolute URL of the entry module.
 * @returns {Promise<Object<string, string>>} The module texts by URL path.
 * @example
 * await fetchModuleGraph(ts, fetch, 'https://host/src-runtime/index.js');
 * // returns {'/src-runtime/index.js': '...', '/src-runtime/Warning.js': '...', ...}
 */
export async function fetchModuleGraph(ts, fetchFunction, entryUrl) {
  const files = {};
  const seen = new Set([entryUrl]);
  // Every module fetches its imports as soon as its own text arrives, so
  // the graph loads as wide as it branches instead of level by level.
  const visit = async (url) => {
    const response = await fetchFunction(url);
    const text = await response.text();
    files[new URL(url).pathname] = text;
    const {importedFiles} = ts.preProcessFile(text, true, false);
    const visits = [];
    for (const {fileName} of importedFiles) {
      if (!fileName.startsWith('./') && !fileName.startsWith('../')) {
        continue;
      }
      const next = new URL(fileName, url).href;
      if (!seen.has(next)) {
        seen.add(next);
        visits.push(visit(next));
      }
    }
    await Promise.all(visits);
  };
  await visit(entryUrl);
  return files;
}
