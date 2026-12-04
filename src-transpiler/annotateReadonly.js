import {isExpandedObject} from './isExpandedObject.js';
/** @import {ExpandedType} from './expandedType.js' */
/**
 * Annotates a type with readonly for internal use (parseJSDoc navigation).
 * Sets readonly on object types and wraps bare strings and literals that
 * need to be expandable containers into atoms, so that parseJSDoc can
 * still navigate into their properties. Mirrors the object-literal
 * handling in the type expanders (`readonly b: number` wraps the same
 * way there). A false flag returns the type untouched.
 * @example
 * annotateReadonly('number', true);
 * // {type: 'atom', atomType: 'number', readonly: true}
 * @example
 * annotateReadonly('number', false);
 * // 'number'
 * @param {ExpandedType} type - The type.
 * @param {boolean} readonly - Readonly flag.
 * @returns {ExpandedType} The annotated type.
 */
function annotateReadonly(type, readonly) {
  if (!readonly) {
    return type;
  }
  if (isExpandedObject(type)) {
    type.readonly = true;
    return type;
  }
  if (typeof type === 'number' || typeof type === 'boolean') {
    return {
      type: 'atom',
      atomType: type,
      readonly: true,
    };
  }
  if (typeof type === 'string') {
    return {
      type: 'atom',
      atomType: type.trim(),
      readonly: true,
    };
  }
  console.warn('annotateReadonly> neither object nor string for type', type);
  return type;
}
export {annotateReadonly};
