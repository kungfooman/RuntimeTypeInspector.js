/** @import {ExpandedType} from './expandedType.js' */
/**
 * Collects every bare type name mentioned inside an expanded type by
 * visiting all values: plain string nodes (`"Foo"`) and reference names
 * (`{type: 'reference', name: 'Foo'}`) alike. Quoted literals (`'"click"'`)
 * are values rather than names and stay out, as do property keys, which
 * are object keys rather than values. Over-collection is benign: callers
 * only keep names that resolve to a harvested typedef, so stray atoms
 * (`number`) or parameter names simply match nothing. Used to close
 * harvested `.ts` typedefs over interface heritage.
 * @example
 * collectTypeNames({type: 'reference', name: 'Partial', args: ['Base']}).join(',');
 * @param {ExpandedType} type - The expanded type to scan.
 * @returns {string[]} The mentioned names, duplicates removed.
 */
function collectTypeNames(type) {
  const found = new Set();
  const isQuoted = (text) => text.length >= 2 &&
    ((text[0] === '"' && text[text.length - 1] === '"') ||
     (text[0] === '\'' && text[text.length - 1] === '\''));
  const visit = (node) => {
    if (typeof node === 'string') {
      // Quoted literals (`'"click"'`) are values, not names.
      if (!isQuoted(node)) {
        found.add(node);
      }
      return;
    }
    if (!node || typeof node !== 'object') {
      return;
    }
    for (const value of Object.values(node)) {
      visit(value);
    }
  };
  visit(type);
  return [...found];
}
export {collectTypeNames};
