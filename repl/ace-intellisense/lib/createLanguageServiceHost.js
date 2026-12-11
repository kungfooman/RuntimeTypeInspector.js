/**
 * Creates the language service host over in memory files, so the editor, the
 * prototypes and the node specs share one host instead of four hand written
 * copies that drifted apart. The versions record stays reachable as
 * `host.versions` so the editor change handler can bump it per keystroke.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {Object<string, string>} files - The virtual file contents by name.
 * @param {Object<string, string>} versions - The mutable version per file.
 * @param {object} options - The compilation settings for the service.
 * @param {string} defaultLibFileName - The lib the service falls back to.
 * @returns {object} The language service host.
 * @example
 * createLanguageServiceHost(ts, {'a.ts': ''}, {'a.ts': '0'}, {}, 'lib.d.ts');
 * // returns a host whose fileExists('a.ts') is true
 */
export function createLanguageServiceHost(ts, files, versions, options, defaultLibFileName) {
  return {
    versions,
    getScriptFileNames() {
      return Object.keys(files);
    },
    getScriptVersion(fileName) {
      return versions[fileName] || '0';
    },
    getScriptSnapshot(fileName) {
      const contents = files[fileName];
      if (contents !== undefined) {
        return ts.ScriptSnapshot.fromString(contents);
      }
      return undefined;
    },
    getSourceFile(fileName, languageVersion) {
      const contents = files[fileName];
      if (contents !== undefined) {
        return ts.createSourceFile(fileName, contents, languageVersion, true);
      }
      return undefined;
    },
    getCompilationSettings() {
      return options;
    },
    getDefaultLibFileName() {
      return defaultLibFileName;
    },
    writeFile() {},
    getCurrentDirectory() {
      return '/';
    },
    getDirectories() {
      return [];
    },
    getCanonicalFileName(fileName) {
      return fileName;
    },
    useCaseSensitiveFileNames() {
      return false;
    },
    getNewLine() {
      return '\n';
    },
    fileExists(fileName) {
      return files[fileName] !== undefined;
    },
    readFile(fileName) {
      return files[fileName];
    },
  };
}
