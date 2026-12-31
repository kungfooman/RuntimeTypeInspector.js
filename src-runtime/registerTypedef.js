import {bumpClassVersion, classes} from './registerClass.js';
import {isPlainFunction} from './isPlainFunction.js';
import {typedefs       } from './typedefs.js';
/**
 * Template parameter names per generic typedef, e.g. `['T']` for
 * `@template T @typedef {...} Box`. Lets generic references like
 * `Box<number>` instantiate by substituting arguments for parameters.
 * @type {Record<string, string[]>}
 */
const typedefTemplates = {};
/**
 * Expanded parameter constraints per generic typedef, parallel to
 * `typedefTemplates` (holes mean unconstrained), e.g. `['Node']` for
 * `@template {Node} TNode`. Lets generic references like
 * `NodeListOf<Node>` check arguments against the declared bound at
 * instantiation. Missing entries mean no recorded constraint.
 * @type {Record<string, unknown[]>}
 */
const typedefConstraints = {};
/**
 * Mutation counter for the typedef registries: bumped on every actual
 * registration so resolution caches (class shapes, mapping
 * instantiations) can tell cached results from stale ones with one
 * integer compare instead of re-deriving.
 * @type {number}
 */
let typedefVersion = 0;
/**
 * @param {string} name - Name of typedef.
 * @param {string|number|boolean|object} typedef - The parsed typedef from source.
 * @param {string[]} [templateParams] - Template parameter names for generic typedefs.
 * @param {unknown[]} [templateConstraints] - Expanded parameter
 * constraints for generic typedefs, parallel to `templateParams`.
 */
function registerTypedef(name, typedef, templateParams, templateConstraints) {
  // If it already exists as object but now it's a string
  if (typeof typedefs[name] === 'object' && typeof typedef === 'string') {
    // console.log("registerTypedef> ignore", name, typedef);
    return;
  }
  if (typedef === 0 || typedef === false) {
    // A name is looked up with a truthiness check, which these two would fail.
    typedef = {
      type: 'atom',
      atomType: typedef,
    };
  }
  typedefs[name] = typedef;
  if (typedef && typeof typedef === 'object') {
    if (classes[name] && isPlainFunction(classes[name])) {
      delete classes[name];
      bumpClassVersion();
    }
  }
  if (Array.isArray(templateParams) && templateParams.length) {
    typedefTemplates[name] = [...templateParams];
  }
  if (Array.isArray(templateConstraints)) {
    const constrained = templateConstraints.some((entry) => entry !== undefined && entry !== null);
    if (constrained) {
      typedefConstraints[name] = [...templateConstraints];
    }
  }
  typedefVersion++;
}
/**
 * Bumps the version for out-of-band registry mutations (test resets that
 * delete keys directly instead of registering).
 */
function bumpTypedefVersion() {
  typedefVersion++;
}
export {
  typedefs,
  typedefTemplates,
  typedefConstraints,
  registerTypedef,
  typedefVersion,
  bumpTypedefVersion,
};
