import {warnedMessageKey, warnedSortKey} from './warnedSortKey.js';
// Hits compares as a number, so 10 sinks below 9 instead of sorting as text beside 1.
/**
 * Hits sorts numerically, not as strings.
 * @returns {boolean} True when 10 compares above 2.
 */
function testWarnedSortKeyHitsNumeric() {
  const base = {
    loc: 'L',
    name: 'a',
    msg: 'm',
    expect: 'string',
    value: 1,
  };
  const lo = warnedSortKey({
    ...base,
    hits: 2,
  }, 'hits');
  const hi = warnedSortKey({
    ...base,
    hits: 10,
  }, 'hits');
  return typeof lo === 'number' && typeof hi === 'number' && lo < hi;
}
// Text columns compare case-insensitively, so `Bbb` sorts beside `bbb` instead of after `Zzz`.
/**
 * Text keys fold case before comparing.
 * @returns {boolean} True when the mixed-case key sorts equal to lowercase.
 */
function testWarnedSortKeyFoldsCase() {
  const upper = warnedSortKey({
    hits: 1,
    loc: 'Bbb#b',
    name: 'X',
    msg: 'M',
    expect: 'string',
    value: 1,
  }, 'loc');
  return upper === 'bbb#b';
}
// Expect and Value sort by their visible text: Expect through the one-line summary, Value through the log preview.
/**
 * Expect and Value read their display text.
 * @returns {boolean} True when the keys match the rendered summary and preview.
 */
function testWarnedSortKeyReadsDisplayText() {
  const base = {
    hits: 1,
    loc: 'L',
    name: 'a',
    msg: 'L> The \'a\' argument has an invalid type. Boom',
    detailStrings: ['Boom'],
    expect: 'number',
    value: 1,
  };
  const expectKey = warnedSortKey({
    ...base,
  }, 'expect');
  const valueKey = warnedSortKey({
    ...base,
    value: {
      a: 1,
    },
  }, 'value');
  const messageKey = warnedSortKey({
    ...base,
  }, 'message');
  const unknownKey = warnedSortKey({
    ...base,
  }, 'bogus');
  return (
    expectKey === 'number' &&
    valueKey === '{"a":1}' &&
    messageKey === 'boom' &&
    unknownKey === ''
  );
}
// Message sorts by the validator detail, not the composed row text: rows
// store `loc> ...` in `msg`, so `msg` alone would sort by loc prefix.
/**
 * Message prefers the first detail string over the composed row text.
 * @returns {boolean} True when details win and an empty list falls back to the message.
 */
function testWarnedMessageKeyPrefersDetail() {
  const detailed = warnedMessageKey({
    msg: 'L> The \'a\' argument has an invalid type. Zebra',
    detailStrings: ['Zebra'],
  });
  const composed = warnedMessageKey({
    msg: 'L> The \'a\' argument has an invalid type. Apple',
    detailStrings: [],
  });
  const missing = warnedMessageKey({
    msg: 'Solo',
  });
  return (
    detailed === 'zebra' &&
    composed === 'l> the \'a\' argument has an invalid type. apple' &&
    missing === 'solo'
  );
}
const tests = [
  testWarnedSortKeyHitsNumeric,
  testWarnedSortKeyFoldsCase,
  testWarnedSortKeyReadsDisplayText,
  testWarnedMessageKeyPrefersDetail,
];
export {tests};
