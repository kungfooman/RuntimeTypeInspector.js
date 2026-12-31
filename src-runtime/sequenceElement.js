import {expandTupleElements } from './expandTupleElements.js';
import {instantiateReference} from './instantiateReference.js';
import {parametersTuple     } from './parametersTuple.js';
import {typedefs            } from './registerTypedef.js';
import {tupleEffective      } from './tupleEffective.js';
import {tupleOptional       } from './tupleOptional.js';
/**
 * Follows names and generic references to an array or tuple type.
 * @example
 * resolveSequence('Names', console.warn); // {type: 'array', elementType: 'string'}
 * @param {*} type - The type.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {*} The array or tuple type, undefined for every other type.
 */
function resolveSequence(type, warn) {
  let target = type;
  for (let i = 0; i < 10 && target; i++) {
    if (target.type === 'array' || target.type === 'tuple') {
      return target;
    }
    if (typeof target === 'string') {
      target = Object.hasOwn(typedefs, target) ? typedefs[target] : undefined;
    } else if (target.type !== 'reference') {
      return undefined;
    } else if (target.name === 'ReadonlyArray') {
      return {
        type: 'array',
        elementType: target.args?.[0] ?? 'any',
      };
    } else if (target.name === 'Readonly' || target.name === 'NonNullable') {
      target = target.args?.[0];
    } else if (target.name === 'Parameters' || target.name === 'ConstructorParameters') {
      target = parametersTuple(target.args?.[0]);
    } else if (Object.hasOwn(typedefs, target.name)) {
      target = instantiateReference(target, warn);
    } else {
      return undefined;
    }
  }
  return undefined;
}
/**
 * The type an array or tuple has behind a key, like `T[number]` or `T[0]`.
 * @example
 * // input: {type: 'array', elementType: 'string'}
 * sequenceElement(expandType('string[]'), {atomType: 'number'}); // 'string'
 * @example
 * sequenceElement(expandType('[1, "a"]'), 1); // '"a"'
 * sequenceElement(expandType('[1, "a"]'), 2); // undefined
 * @param {*} sequence - The array or tuple type.
 * @param {*} key - A name, a number or a whole kind of keys.
 * @returns {*} The type, undefined without such a key.
 */
function sequenceElement(sequence, key) {
  const isAnyIndex = key?.atomType === 'number';
  if (key === 'length') {
    return 'number';
  }
  const position = typeof key === 'object' ? NaN : Number(key);
  const isIndex = String(position) === String(key) && Number.isInteger(position) && position >= 0;
  if (!isAnyIndex && !isIndex) {
    return undefined;
  }
  if (sequence.type === 'array') {
    return sequence.elementType;
  }
  const {expanded, variadic, variadicPos, error} = expandTupleElements(sequence.elements);
  if (error) {
    return undefined;
  }
  const members = expanded.map(tupleEffective);
  if (expanded.some(tupleOptional)) {
    members.push('undefined');
  }
  if (variadic) {
    members.push(variadic.elementType);
  }
  const isFixed = !variadic || position < variadicPos;
  if (isIndex && isFixed) {
    const element = expanded[position];
    if (!tupleOptional(element)) {
      return tupleEffective(element);
    }
    return {
      type: 'union',
      members: [tupleEffective(element), 'undefined'],
      optional: false,
    };
  }
  // Behind a rest element the exact position is unknown.
  return members.length ? {
    type: 'union',
    members,
    optional: false,
  } : 'never';
}
export {resolveSequence, sequenceElement};
