import {resolveSequence} from './sequenceElement.js';
import {unionMembersOf } from './unionMembersOf.js';
/**
 * Writes out a rest element whose type is a name or a union, for example
 * `...args: [string, number] | [number]`. Every member of the union makes a
 * tuple of its own.
 * @param {any[]} elements - The tuple elements.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {any[][]|undefined} One list of elements for every member, or
 * undefined when there is nothing to write out.
 * @example
 * restVariants(expandType('[...([1] | [2, 3])]').elements, console.warn).length; // 2
 * restVariants(expandType('[1, ...string[]]').elements, console.warn); // undefined
 */
function restVariants(elements, warn) {
  for (const [index, element] of elements.entries()) {
    const isNamed = element?.type === 'tupleMember' && element.dotDot;
    if (!isNamed && element?.type !== 'rest') {
      continue;
    }
    const annotation = isNamed ? element.elementType : element.annotation;
    if (annotation?.type === 'array' || annotation?.type === 'tuple') {
      continue;
    }
    const sequences = (unionMembersOf(annotation) ?? [annotation]).map((member) => (
      resolveSequence(member, warn)
    ));
    if (sequences.includes(undefined)) {
      continue;
    }
    return sequences.map((sequence) => [
      ...elements.slice(0, index),
      {
        type: 'rest',
        annotation: sequence,
      },
      ...elements.slice(index + 1),
    ]);
  }
  return undefined;
}
export {restVariants};
