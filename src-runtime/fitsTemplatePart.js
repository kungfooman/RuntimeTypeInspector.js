import {recurse} from './validators.js';
/**
 * Whether a piece of text can stand for the open part of a template literal.
 * @example
 * fitsTemplatePart('12', 'number'); // true
 * fitsTemplatePart('x', 'number'); // false
 * @param {string} text - The text found in place of the part.
 * @param {*} type - The type of the part.
 * @returns {boolean} True when it fits.
 */
function fitsTemplatePart(text, type) {
  if (type === 'number') {
    return text !== '' && Number.isFinite(Number(text));
  }
  if (type.type === 'bigint') {
    return /^-?(0|[1-9]\d*|0x[\da-f]+|0b[01]+|0o[0-7]+)$/i.test(text);
  }
  return recurse(text, type, 'template', 'part', false, () => undefined, 0);
}
export {fitsTemplatePart};
