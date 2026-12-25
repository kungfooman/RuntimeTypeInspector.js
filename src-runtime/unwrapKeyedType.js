import {prototypeShape, mergedClassShape           } from './classShape.js';
import {createTypeFromIndexedAccess} from './createTypeFromIndexedAccess.js';
import {instantiateReference       } from './instantiateReference.js';
import {classes                    } from './registerClass.js';
import {typedefs                   } from './registerTypedef.js';
import {validators                 } from './validators.js';
/**
 * Takes one step from a type towards the structure that has its keys. Names,
 * generics, indexed access and conditions stand for another type, and some
 * utility types change properties without changing which keys exist.
 * @example
 * // input: {type: 'reference', name: 'Partial', args: [{type: 'object', properties: {a: 'string'}}]}
 * unwrapKeyedType(expandType('Partial<{a: string}>'), console.warn);
 * // {type: 'object', properties: {a: 'string'}}
 * @example
 * unwrapKeyedType(expandType('{a: string}'), console.warn); // undefined, has its own keys
 * @param {*} type - The type whose keys are wanted.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {*} The type it stands for, undefined when there is nothing to unwrap.
 */
function unwrapKeyedType(type, warn) {
  const name = typeof type === 'string' ? type : type?.type;
  if (classes[name]) {
    return mergedClassShape(name);
  }
  if (Object.hasOwn(typedefs, name)) {
    return typedefs[name];
  }
  const native = validators.lookupGlobalConstructor?.(name);
  if (typeof native === 'function') {
    return prototypeShape(native);
  }
  if (name === 'atom') {
    return type.atomType;
  }
  if (name === 'indexedAccess') {
    return createTypeFromIndexedAccess(type, warn);
  }
  if (name === 'condition') {
    const decision = validators.evaluateCondition(type.checkType, type.extendsType, warn);
    if (decision === undefined) {
      return undefined;
    }
    return decision ? type.trueType : type.falseType;
  }
  if (name !== 'reference') {
    return undefined;
  }
  if (['Partial', 'Required', 'Readonly', 'NoInfer'].includes(type.name)) {
    return type.args[0];
  }
  return instantiateReference(type, warn);
}
export {unwrapKeyedType};
