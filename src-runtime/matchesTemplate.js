import {fitsTemplatePart} from './fitsTemplatePart.js';
/**
 * Matches a text against one pattern of a template literal type. Like in
 * `tsc` every open part takes as little text as possible, at least one
 * character when the next part follows directly, and the last one the rest.
 * @example
 * // input: {quasis: ['a-', ''], types: ['number']}
 * matchesTemplate(templatePatterns(expandType('`a-${number}`'))[0], 'a-12'); // true
 * matchesTemplate(templatePatterns(expandType('`a-${number}`'))[0], 'a-b'); // false
 * @param {{quasis: string[], types: *[]}} pattern - The pattern.
 * @param {string} text - The text.
 * @returns {boolean} True when the text matches.
 */
function matchesTemplate({quasis, types}, text) {
  if (!types.length) {
    return text === quasis[0];
  }
  if (!quasis.join('') && types.every((type) => type === 'string')) {
    // Nothing but `string` parts is `string` itself, the empty text included.
    return true;
  }
  const [start] = quasis;
  const end = quasis[types.length];
  const isFramed = text.startsWith(start) && text.endsWith(end);
  if (!isFramed || text.length < start.length + end.length) {
    return false;
  }
  const middle = text.slice(start.length, text.length - end.length);
  let position = 0;
  return types.every((type, index) => {
    const separator = quasis[index + 1];
    let stop = middle.length;
    if (index < types.length - 1) {
      stop = separator ? middle.indexOf(separator, position) : position + 1;
    }
    if (stop < position) {
      return false;
    }
    const part = middle.slice(position, stop);
    position = stop + separator.length;
    return fitsTemplatePart(part, type);
  });
}
export {matchesTemplate};
