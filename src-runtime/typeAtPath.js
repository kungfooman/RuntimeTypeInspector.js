import {matchIndexSignature} from './matchIndexSignature.js';
import {unwrapKeyedType    } from './unwrapKeyedType.js';
import {resolveObjectSide  } from './resolveObjectSide.js';
import {tupleEffective     } from './tupleEffective.js';
/**
 * Type found by following property names and array positions into a type,
 * the way a destructuring pattern follows them into a value.
 * @example
 * typeAtPath(expandType('{a: {b: number}[]}'), ['a', 0, 'b']); // 'number'
 * @example
 * // absent members of a union have nothing to follow, the others decide
 * typeAtPath(expandType('{a: number} | undefined'), ['a']); // 'number'
 * @example
 * typeAtPath(expandType('any'), ['a']); // undefined
 * @param {*} type - The expanded type to start from.
 * @param {(string|number)[]} path - Property names and array positions.
 * @param {number} depth - Steps taken without following the path, to detect recursion.
 * @returns {*} The type, undefined when the type says nothing about the path.
 */
function typeAtPath(type, path, depth = 0) {
  if (depth > 25) {
    return undefined;
  }
  if (path.length === 0) {
    return type;
  }
  // Partial makes its properties optional, which only the shape below knows.
  const unwrapped = type?.name === 'Partial' ? undefined : unwrapKeyedType(type, () => undefined);
  if (unwrapped !== undefined) {
    return typeAtPath(unwrapped, path, depth + 1);
  }
  if (type?.type === 'union') {
    const found = type.members.map(member => typeAtPath(member, path, depth + 1));
    const members = found.filter(member => member !== undefined);
    if (members.length < 2) {
      return members[0];
    }
    return {
      type: 'union',
      members,
    };
  }
  const [key, ...rest] = path;
  if (typeof key === 'number') {
    if (type?.type === 'array') {
      return typeAtPath(type.elementType, rest);
    }
    if (type?.type !== 'tuple') {
      return undefined;
    }
    const last = type.elements.at(-1);
    const isRest = last?.type === 'rest' || last?.dotDot === true;
    if (isRest && key >= type.elements.length - 1) {
      return typeAtPath(last.annotation ?? last.elementType, path);
    }
    return typeAtPath(tupleEffective(type.elements[key]), rest);
  }
  if (type?.type === 'record') {
    return typeAtPath(type.val, rest);
  }
  const shape = resolveObjectSide(type, () => undefined);
  if (shape?.properties && Object.hasOwn(shape.properties, key)) {
    return typeAtPath(shape.properties[key], rest);
  }
  return typeAtPath(matchIndexSignature(type, key)?.indexType, rest);
}
export {typeAtPath};
