/**
 * Tells whether a type reads as a bare function type (`() => void` or
 * `new () => Date`): it has call or construct signatures and no properties.
 * That is the shape a written type must wrap in parentheses next to `|`,
 * `&` or a postfix, because `() => void | 1` and `() => void[]` read as
 * functions returning `void | 1` and `void[]`. An object with properties
 * spells its signatures inside braces and needs no grouping.
 * @param {import('typescript').Type} type - The type to test.
 * @returns {boolean} True for a signature-only object type.
 * @example
 * // input: type Handler = () => void;
 * isFunctionShape(handlerType); // returns true
 * @example
 * // input: type Callable = {(): void; name: string};
 * isFunctionShape(callableType); // returns false
 */
export function isFunctionShape(type) {
  const signatures = type.getCallSignatures().length + type.getConstructSignatures().length;
  return signatures > 0 && type.getProperties().length === 0;
}
