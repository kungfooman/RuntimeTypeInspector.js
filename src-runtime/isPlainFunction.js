/**
 * Whether a function is not written as a `class`. Only a class creates a type
 * of its own name for certain. A plain function may be a constructor, or it
 * may just share its name with a type.
 * @param {Function} fn - The function or class.
 * @returns {boolean} False for a class, also for a built-in one.
 * @example
 * isPlainFunction(function Box() {}); // true
 * isPlainFunction(class Box {}); // false
 */
function isPlainFunction(fn) {
  const source = Function.prototype.toString.call(fn);
  return !/^class\b/.test(source) && !/\{\s*\[native code\]\s*\}$/.test(source);
}
export {isPlainFunction};
