import {completionDocText} from './completionDocText.js';
/**
 * The most entries that get their details fetched. Details cost a checker
 * walk each, and a member list of a DOM object holds hundreds of entries,
 * so fetching all of them took seconds per keystroke.
 */
const detailBudget = 100;
/**
 * Maps the language service completions at an offset to ACE completion
 * records, fetching per entry details for the tooltip and mapping the TS
 * sort text to an ACE score so the order the checker suggests survives.
 * Only entries starting with the typed prefix are kept, case ignored, and
 * only the first entries in the checker's order get details: the rest keep
 * their name as caption and show no doc popup.
 * @param {import('typescript').LanguageService} services - The language service.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {string} fileName - The virtual editor file.
 * @param {number} offset - The character offset for completion.
 * @param {string} [prefix] - The identifier part typed so far, empty for all.
 * @returns {Array<object>} The ACE completion records, empty when none apply.
 * @example
 * completionsAtOffset(services, ts, 'example.ts', 0); // returns an array
 * @example
 * completionsAtOffset(services, ts, 'example.ts', 4, 'hel');
 * // returns only the entries whose name starts with hel, like helloWorld
 */
export function completionsAtOffset(services, ts, fileName, offset, prefix = '') {
  const completions = services.getCompletionsAtPosition(fileName, offset, {
    includeCompletionsForModuleExports: true,
    includeCompletionsWithInsertText: true,
  });
  if (!completions || !completions.entries) {
    return [];
  }
  const lowerPrefix = prefix.toLowerCase();
  const kept = completions.entries.filter((entry) => {
    return entry.name.toLowerCase().startsWith(lowerPrefix);
  });
  const ranked = [...kept].sort((a, b) => a.sortText.localeCompare(b.sortText));
  const detailed = new Set(ranked.slice(0, detailBudget));
  return kept.map(entry => {
    let details;
    if (detailed.has(entry)) {
      details = services.getCompletionEntryDetails(
        fileName,
        offset,
        entry.name,
        undefined,
        entry.source,
        undefined,
        undefined,
      );
    }
    let caption = entry.name;
    if (details && details.displayParts) {
      caption = ts.displayPartsToString(details.displayParts);
    }
    return {
      caption,
      value: entry.insertText || entry.name,
      meta: entry.kind || 'unknown',
      docText: completionDocText(ts, details),
      score: 10000 - (parseInt(entry.sortText) || 10000),
    };
  });
}
