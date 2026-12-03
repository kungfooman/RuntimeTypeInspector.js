import {variables} from './registerVariable.js';
/**
 * Resolves a `typeof X` node to an object shape with `any` index
 * signatures when `X` names a registered non-nullish value: the value
 * proves an object lives there, but its members are declaration-site
 * knowledge the runtime cannot see (each bundled module keeps its own
 * `defaultOptions`, so baking one module's keys in would lie for the
 * rest). The `any` bag is the same shape `Partial<any>` already builds:
 * every object passes, primitives and nullish values still fail, and
 * declared siblings keep their own checks. Anything else (an
 * unregistered name, a nullish value) yields undefined, and callers fail
 * closed like today.
 * @example
 * typeofObjectShape({type: 'typeof', argument: 'missing'});
 * @param {*} type - The type node to resolve.
 * @returns {object|undefined} The object shape or undefined.
 */
function typeofObjectShape(type) {
  if (!type || type.type !== 'typeof' || typeof type.argument !== 'string') {
    return;
  }
  if (!Object.prototype.hasOwnProperty.call(variables, type.argument)) {
    return;
  }
  const value = variables[type.argument];
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    return;
  }
  return {
    type: 'object',
    properties: {},
    indexSignatures: [
      {
        type: 'indexSignature',
        indexType: 'any',
        indexParameters: [{
          type: 'parameter',
          paramType: 'string',
          name: 'k',
        }],
      },
      {
        type: 'indexSignature',
        indexType: 'any',
        indexParameters: [{
          type: 'parameter',
          paramType: 'number',
          name: 'n',
        }],
      },
    ],
  };
}
export {typeofObjectShape};
