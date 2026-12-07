/**
 * Escapes HTML metacharacters for tooltip content, because completion details
 * carry raw type strings like `Array<T>` that must render as text, never as
 * markup the tooltip would otherwise parse.
 * @param {string} text - The raw tooltip text.
 * @returns {string} The escaped text.
 * @example
 * escapeHtml('<T> & "q"'); // returns '&lt;T&gt; &amp; &quot;q&quot;'
 */
export function escapeHtml(text) {
  return text.replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
