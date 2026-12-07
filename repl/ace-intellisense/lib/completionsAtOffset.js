/**
 * Maps the language service completions at an offset to ACE completion
 * records, fetching per entry details for the tooltip and mapping the TS
 * sort text to an ACE score so the order the checker suggests survives.
 * @param {import('typescript').LanguageService} services - The language service.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {string} fileName - The virtual editor file.
 * @param {number} offset - The character offset for completion.
 * @returns {Array<object>} The ACE completion records, empty when none apply.
 * @example
 * completionsAtOffset(services, ts, 'example.ts', 0); // returns an array
 */
import {completionDocHtml} from './completionDocHtml.js';
export function completionsAtOffset(services, ts, fileName, offset) {
  const completions = services.getCompletionsAtPosition(fileName, offset, {
    includeCompletionsForModuleExports: true,
    includeCompletionsWithInsertText: true,
  });
  if (!completions || !completions.entries) {
    return [];
  }
  return completions.entries.map(entry => {
    const details = services.getCompletionEntryDetails(fileName, offset, entry.name, undefined, entry.source, undefined, undefined);
    let caption = entry.name;
    if (details && details.displayParts) {
      caption = ts.displayPartsToString(details.displayParts);
    }
    return {
      caption,
      value: entry.insertText || entry.name,
      meta: entry.kind || 'unknown',
      docHTML: completionDocHtml(ts, details),
      score: 10000 - (parseInt(entry.sortText) || 10000),
    };
  });
}
