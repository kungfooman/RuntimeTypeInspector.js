/**
 * Sort text of the Message column: the first detail string when the row
 * carries one, else the composed row message. Rows store the composed
 * `loc> ...` text in `msg`, so reading `msg` alone would sort every row
 * by its own loc prefix instead of the failure text.
 * @param {{msg: *, detailStrings: *}} warnObj - The warning row.
 * @returns {string} Lowercased sort key.
 * @example
 * warnedMessageKey({msg: 'L> bad. Zebra', detailStrings: ['Zebra']}); // 'zebra'
 * @example
 * warnedMessageKey({msg: 'Solo'}); // 'solo'
 */
function warnedMessageKey(warnObj) {
  const details = Array.isArray(warnObj.detailStrings) ? warnObj.detailStrings : [];
  const first = details.length > 0 ? details[0] : warnObj.msg;
  return String(first ?? '').toLowerCase();
}
export {warnedMessageKey};
