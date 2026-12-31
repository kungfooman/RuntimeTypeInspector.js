import {isPlainFunction} from './isPlainFunction.js';
/**
 * Whether a function creates instances: every class, and a plain function
 * whose prototype was extended or replaced. The signature of any other
 * function is unknown when the program runs.
 * @param {Function} fn - The function or class.
 * @returns {boolean} False for a plain function without a prototype of its own.
 * @example
 * isConstructorLike(class Box {}); // true
 * isConstructorLike(function write(text) {}); // false
 */
function isConstructorLike(fn) {
  if (!isPlainFunction(fn)) {
    return true;
  }
  const {prototype} = fn;
  if (!prototype) {
    return false;
  }
  const isExtended = Object.getOwnPropertyNames(prototype).length > 1;
  return isExtended || Object.getPrototypeOf(prototype) !== Object.prototype;
}
export {isConstructorLike};
