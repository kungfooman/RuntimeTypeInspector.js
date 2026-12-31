/** Stands for a property whose getter throws. */
const unreadable = Symbol('unreadable');
/**
 * Reads a property for a check. A getter may throw on purpose, and a check
 * must not throw where the checked program would not even read the property.
 * @param {*} value - The object.
 * @param {string} key - The property name.
 * @returns {*} The property value, or `unreadable` when its getter throws.
 * @example
 * const a = 1;
 * readProperty({a}, 'a'); // 1
 */
function readProperty(value, key) {
  try {
    return value[key];
  } catch {
    return unreadable;
  }
}
export {readProperty, unreadable};
