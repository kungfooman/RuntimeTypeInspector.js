/**
 * Builds the hover tooltip HTML from the stock quick info string plus the
 * expanded shapes: the `type X = alias` header rewrites to the expansion, and
 * each expansion that adds information appends as its own Expanded section,
 * so the reader sees both the name and the shape that hides behind it.
 * @param {string} fullString - The stock quick info display string.
 * @param {string} expanded - The alias suppressed expansion, if any.
 * @param {string} expandedAliased - The alias preserving expansion, if any.
 * @returns {string} The tooltip HTML with newlines as breaks.
 * @example
 * hoverDisplayHtml('type keysHi = keyof hi', '"hai" | "hi"', 'keyof hi');
 * // returns 'type keysHi = "hai" | "hi"<br><br>Expanded A: "hai" | "hi"<br><br>Expanded B: keyof hi'
 */
export function hoverDisplayHtml(fullString, expanded, expandedAliased) {
  let display = fullString;
  const equalsIndex = fullString.indexOf(' = ');
  const hasExpansion = expanded !== '';
  if (equalsIndex !== -1 && hasExpansion && expanded !== fullString.substring(equalsIndex + 3)) {
    display = fullString.substring(0, equalsIndex + 3) + expanded;
  }
  const originalTypeStr = fullString.trim();
  if (hasExpansion && expanded !== originalTypeStr) {
    display += '\n\nExpanded A: ' + expanded;
  }
  if (expandedAliased !== '' && expandedAliased !== originalTypeStr && expandedAliased !== expanded) {
    display += '\n\nExpanded B: ' + expandedAliased;
  }
  return display.replace(/\n/g, '<br>');
}
