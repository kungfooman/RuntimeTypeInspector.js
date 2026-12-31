import {isPlainFunction} from './isPlainFunction.js';
import {typedefs       } from './typedefs.js';
import {typeKeywords   } from './typeKeywords.js';
/** @type {Record<string, Function>} */
const classes = {};
/**
 * Mutation counter for the class registry (see `typedefVersion`): lets
 * resolution caches invalidate on re-registration with one compare.
 * @type {number}
 */
let classVersion = 0;
/**
 * Registers a class constructor. The optional canonical name is the
 * spelling from before bundling/minification (`registerClass(Vec, "Vec")`
 * while the runtime binding is already `e`): the string registry keeps
 * the pre-bundle spelling, so every name read (`classes[type]`,
 * `registeredNameOf`, diagnosis paths) answers with the original name.
 * Without it the runtime constructor name is used, as before.
 * A plain function does not hide a typedef of the same name.
 * @param {Function} theClass - The class.
 * @param {string} [canonicalName] - Pre-bundle spelling.
 */
function registerClass(theClass, canonicalName) {
  const name = typeof canonicalName === 'string' && canonicalName ?
    canonicalName :
    theClass.name;
  const typedef = typedefs[name];
  // No class can have such a name, but a function named `any` or `string` can.
  if (typeKeywords.has(name)) {
    return;
  }
  if (typedef && typeof typedef === 'object' && isPlainFunction(theClass)) {
    return;
  }
  classes[name] = theClass;
  classVersion++;
}
/**
 * Bumps the version for out-of-band registry mutations (test resets that
 * delete keys directly instead of registering).
 */
function bumpClassVersion() {
  classVersion++;
}
export {classes, registerClass, classVersion, bumpClassVersion};
