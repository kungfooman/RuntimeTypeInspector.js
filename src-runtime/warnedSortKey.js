import {humanizeExpect} from './humanizeExpect.js';
import {previewValue  } from './previewValue.js';
/**
 * Sort text of the Message column: the first detail string when the row
 * carries one, else the composed row message. Rows store the composed
 * `loc> ...` text in `msg`, so reading `msg` alone would sort every row
 * by its own loc prefix instead of the failure text.
 * @param {{msg: *, detailStrings: *}} warnObj - The warning row.
 * @returns {string} Lowercased sort key.
 */
function warnedMessageKey(warnObj) {
  const details = Array.isArray(warnObj.detailStrings) ? warnObj.detailStrings : [];
  const first = details.length > 0 ? details[0] : warnObj.msg;
  return String(first ?? '').toLowerCase();
}
/**
 * Sort value of one error-table row for one sortable column: hit counts
 * stay numbers so the busiest row sinks or floats numerically, every other
 * column compares case-insensitively so `Bbb` sorts beside `bbb` instead
 * of after `Zzz`. Expect renders through its one-line panel summary and
 * Value through its log preview, so the order matches the visible text.
 * Unknown column ids sort as empty text, never throw.
 * @param {{hits: number, loc: *, name: *, msg: *, detailStrings: *, expect: *, value: *}} warnObj - The warning row.
 * @param {string} id - Sort column id (`hits`, `loc`, `name`, `expect`, `value` or `message`).
 * @returns {string|number} Sort key.
 * @example
 * warnedSortKey({hits: 3, loc: 'B#b', name: 'x', msg: 'boom', detailStrings: ['boom'], expect: 'string', value: 1}, 'loc'); // 'b#b'
 */
function warnedSortKey(warnObj, id) {
  if (id === 'hits') {
    return warnObj.hits;
  }
  if (id === 'loc') {
    return String(warnObj.loc ?? '').toLowerCase();
  }
  if (id === 'name') {
    return String(warnObj.name ?? '').toLowerCase();
  }
  if (id === 'expect') {
    const {summary} = humanizeExpect(warnObj.expect);
    return summary.toLowerCase();
  }
  if (id === 'value') {
    return previewValue(warnObj.value).toLowerCase();
  }
  if (id === 'message') {
    return warnedMessageKey(warnObj);
  }
  return '';
}
export {warnedSortKey, warnedMessageKey};
