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
  const name = type?.type === 'typeof' ? type.argument : undefined;
  const fn = classes[name] ?? variables[name];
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
  const isCallable = target?.type === 'function' || target?.type === 'new';
  if (!isCallable || !Array.isArray(target.parameters)) {
    return undefined;
  }
  const elements = target.parameters.map((parameter) => {
    const rest = parameter?.type === 'array' ? parameter.elementType?.paramType : undefined;
    return rest === undefined ? parameter.paramType ?? 'any' : {
      type: 'rest',
      annotation: rest,
    };
  });
  return {
    type: 'tuple',
    elements,
  };
}
export {isUnknownSignature, parametersTuple};
