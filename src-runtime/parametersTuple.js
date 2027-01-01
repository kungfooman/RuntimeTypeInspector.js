import {isConstructorLike} from './isConstructorLike.js';
import {classes          } from './registerClass.js';
import {typedefs         } from './registerTypedef.js';
import {variables        } from './registerVariable.js';
/**
 * Whether a type is `typeof` of a plain function. Such a function is known,
 * but its parameter and return types are not.
 * @param {*} type - The type.
 * @returns {boolean} True for `typeof write` with a function `write`.
 * @example
 * isUnknownSignature({type: 'typeof', argument: 'Missing'}); // false
 */
function isUnknownSignature(type) {
  const fn = classes[type?.argument] ?? variables[type?.argument];
  return typeof fn === 'function' && !isConstructorLike(fn);
}
/**
 * The tuple behind `Parameters` or `ConstructorParameters`.
 * @param {*} type - The function type.
 * @returns {*} The tuple, undefined when the parameters are unknown.
 * @example
 * // input: {type: 'function', parameters: [{type: 'parameter', paramType: 'string', name: 'a'}]}
 * parametersTuple(expandType('(a: string) => void')); // {type: 'tuple', elements: ['string']}
 */
function parametersTuple(type) {
  if (isUnknownSignature(type)) {
    return {
      type: 'array',
      elementType: 'any',
    };
  }
  const target = typeof type === 'string' ? typedefs[type] : type;
  if (!Array.isArray(target?.parameters)) {
    return undefined;
  }
  const elements = target.parameters.map((parameter) => (
    parameter.type === 'array' ? {
      type: 'rest',
      annotation: parameter.elementType.paramType,
    } : parameter.paramType
  ));
  return {
    type: 'tuple',
    elements,
  };
}
export {isUnknownSignature, parametersTuple};
