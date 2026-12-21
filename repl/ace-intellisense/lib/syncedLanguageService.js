import {createLanguageServiceHost} from './createLanguageServiceHost.js';
/**
 * Builds a language service over one ACE editor's text plus the given base
 * files and keeps it in step: every change of the editor stores the new
 * text and bumps the file version, so the next question the service is
 * asked sees what the reader typed. Each editor gets its own service, so
 * two editors never see each other's declarations as duplicates.
 * @param {object} ts - The TypeScript compiler API.
 * @param {object} editor - The ACE editor.
 * @param {Object<string, string>} baseFiles - The lib and module texts the editor builds on, by name.
 * @param {string} fileName - The name the editor's text has in the service.
 * @param {object} compilerOptions - The compilation settings, `lib` first.
 * @returns {{services: object, files: object, versions: object}} The service plus its live files and versions.
 * @example
 * const {services, files} = syncedLanguageService(ts, editor, baseFiles, 'input.js', options);
 * // files['input.js'] follows editor.getValue() after every change
 */
export function syncedLanguageService(ts, editor, baseFiles, fileName, compilerOptions) {
  const files = {...baseFiles, [fileName]: editor.getValue()};
  const versions = {[fileName]: '0'};
  const [defaultLibFileName] = compilerOptions.lib;
  const host = createLanguageServiceHost(ts, files, versions, compilerOptions, defaultLibFileName);
  const services = ts.createLanguageService(host);
  editor.on('change', () => {
    files[fileName] = editor.getValue();
    versions[fileName] = String(Number(versions[fileName]) + 1);
  });
  return {services, files, versions};
}
