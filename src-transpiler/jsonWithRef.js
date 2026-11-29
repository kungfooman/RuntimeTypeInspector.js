/**
 * JSON with one exception: the `ref` value is a live expression, not
 * data. Serializes with a quoted placeholder, then splices the live
 * expression in: every other byte (including pretty-print newlines)
 * stays identical to a plain stringify, so golden diffs show exactly
 * one added property on its own line.
 * @param {object} obj - The reference node to serialize.
 * @param {string} ref - The live binding expression.
 * @returns {string} Serialized node with `ref` spliced in.
 * @example
 * jsonWithRef({type: 'reference', name: 'Vec', args: []}, 'Vec');
 * // {"type": "reference", "name": "Vec", "args": [], "ref": Vec} pretty-printed
 */
function jsonWithRef(obj, ref) {
  const placeholder = '__RTI_REF__';
  const withMarker = {
    ...obj,
    ref: placeholder,
  };
  const text = JSON.stringify(withMarker, null, 2);
  return text.replace(JSON.stringify(placeholder), ref);
}
export {jsonWithRef};
