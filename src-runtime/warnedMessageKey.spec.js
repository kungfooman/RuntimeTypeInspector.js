import {warnedMessageKey} from './warnedMessageKey.js';
// Message prefers the validator detail over the composed row text: rows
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
  testWarnedMessageKeyPrefersDetail,
];
export {tests};
