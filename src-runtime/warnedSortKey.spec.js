import {warnedSortKey} from './warnedSortKey.js';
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
const tests = [
  testWarnedSortKeyHitsNumeric,
  testWarnedSortKeyFoldsCase,
  testWarnedSortKeyReadsDisplayText,
];
export {tests};
