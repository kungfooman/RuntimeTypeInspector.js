/**
 * Whether a binding pattern declares `name` (Identifier, destructuring,
 * defaults, rest).
 * @param {object} pattern - Babel pattern node.
 * @param {string} name - Binding name.
 * @returns {boolean} True when declared.
 * @example
 * declaresBinding({type: 'Identifier', name: 'Vec'}, 'Vec'); // true
 */
function declaresBinding(pattern, name) {
  if (!pattern) {
    return false;
  }
  switch (pattern.type) {
    case 'Identifier':
      return pattern.name === name;
    case 'ObjectPattern':
      return (pattern.properties || []).some((prop) => {
        if (prop.type === 'RestElement') {
          return declaresBinding(prop.argument, name);
        }
        return declaresBinding(prop.value, name);
      });
    case 'ArrayPattern':
      return (pattern.elements || []).some((element) => declaresBinding(element, name));
    case 'AssignmentPattern':
      return declaresBinding(pattern.left, name);
    case 'RestElement':
      return declaresBinding(pattern.argument, name);
    default:
      return false;
  }
}
export {declaresBinding};
