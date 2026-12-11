/**
 * Builds the completion tooltip HTML from the entry details: the display
 * parts first, then the documentation, then one line per JSDoc tag. Every
 * piece escapes exactly once, because the old inline version escaped the
 * assembled tag line a second time and rendered `&amp;amp;` for generics.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').CompletionEntryDetails|undefined} details - The entry details.
 * @returns {string} The tooltip HTML, empty when there are no details.
 * @example
 * completionDocHtml(ts, undefined); // returns ''
 */
import {escapeHtml} from './escapeHtml.js';
export function completionDocHtml(ts, details) {
  if (details === undefined) {
    return '';
  }
  let content = '';
  if (details.displayParts) {
    content += escapeHtml(ts.displayPartsToString(details.displayParts)) + '<br>';
  }
  if (details.documentation) {
    content += escapeHtml(ts.displayPartsToString(details.documentation)).replace(/\n/g, '<br>') + '<br>';
  }
  if (details.tags) {
    content += '<br>';
    details.tags.forEach(tag => {
      let tagText = '@' + tag.name;
      if (tag.parameterName) {
        tagText += ' — ' + tag.parameterName;
      }
      if (tag.text) {
        const tagBody = typeof tag.text === 'string' ? tag.text : ts.displayPartsToString(tag.text);
        tagText += ' ' + tagBody;
      }
      content += escapeHtml(tagText).replace(/\n/g, '<br>') + '<br>';
    });
  }
  return '<div style="white-space: pre-wrap;">' + content + '</div>';
}
