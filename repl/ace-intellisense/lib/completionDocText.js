/**
 * Builds the completion tooltip text from the entry details: the display
 * parts first, then the documentation, then a blank line and one line per
 * JSDoc tag. ACE writes `docText` with `textContent` into a tooltip that
 * keeps line breaks, so the text needs no markup and no escaping: a generic
 * like `Array<string>` shows exactly as written.
 * @param {import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').CompletionEntryDetails|undefined} details - The entry details.
 * @returns {string} The tooltip text, empty when there are no details.
 * @example
 * completionDocText(ts, {displayParts: [{kind: 'text', text: 'const a: 1'}]});
 * // returns 'const a: 1'
 * @example
 * completionDocText(ts, undefined); // returns ''
 */
export function completionDocText(ts, details) {
  if (details === undefined) {
    return '';
  }
  const lines = [];
  if (details.displayParts) {
    lines.push(ts.displayPartsToString(details.displayParts));
  }
  if (details.documentation) {
    lines.push(ts.displayPartsToString(details.documentation));
  }
  if (details.tags) {
    lines.push('');
    details.tags.forEach((tag) => {
      let tagText = '@' + tag.name;
      if (tag.parameterName) {
        tagText += ' — ' + tag.parameterName;
      }
      if (tag.text) {
        const tagBody = typeof tag.text === 'string' ? tag.text : ts.displayPartsToString(tag.text);
        tagText += ' ' + tagBody;
      }
      lines.push(tagText);
    });
  }
  return lines.join('\n');
}
