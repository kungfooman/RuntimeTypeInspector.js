/**
 * Builds one sidebar row per demo file, because the picker must preserve the
 * custom `ts` compiler choice across file switches and mark the open file.
 * @param {Array<string>} fileNames - The bare demo file names the picker shows.
 * @param {string|null} codeParam - The raw `code` query value, if any.
 * @param {string|null} tsParam - The raw `ts` query value, if any.
 * @returns {Array<{name: string, href: string, active: boolean}>} One row per file.
 * @example
 * filePickerEntries(['code-00.ts'], 'code-00.ts', null);
 * // returns [{name: 'code-00.ts', href: 'editor.html?code=code-00.ts', active: true}]
 */
import {resolveCodePath} from './resolveCodePath.js';
export function filePickerEntries(fileNames, codeParam, tsParam) {
  const activePath = resolveCodePath(codeParam);
  return fileNames.map((name) => {
    const params = new URLSearchParams();
    if (tsParam) {
      params.set('ts', tsParam);
    }
    params.set('code', name);
    return {
      name,
      href: 'editor.html?' + params.toString(),
      active: resolveCodePath(name) === activePath,
    };
  });
}
