/**
 * Member name from a property or method key node: quoted library keys
 * (`"click": Event`) strip to their value, numeric keys stringify, and
 * everything else renders through the caller-supplied converter, so this
 * module never imports the converter back (same callback injection as
 * heritageEntryToJSDoc). Bare identifiers stay bare.
 * @param {object} key - The key node (`Identifier`, `StringLiteral`, ...).
 * @param {Function} convert - Renders non-literal keys (ts2js's converter).
 * @returns {string} The member name.
 * @example
 * memberKeyName({type: 'StringLiteral', value: 'click'}, (node) => node.name);
 * // 'click'
 * @example
 * memberKeyName({type: 'Identifier', name: 'normal'}, (node) => node.name);
 * // 'normal'
 */
function memberKeyName(key, convert) {
  if (key?.type === 'StringLiteral') {
    return key.value;
  }
  if (key?.type === 'NumericLiteral') {
    return String(key.value);
  }
  return convert(key);
}
export {memberKeyName};
