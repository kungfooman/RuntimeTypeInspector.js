/**
 * Reads an inputs scope with the values its input elements hold right now.
 * A generic view's inputs are the only copy of what the reader typed, so a
 * scope that rendered its inputs records the input nodes, and everything
 * that digs deeper asks this helper for the current arguments instead of
 * trusting a copy taken earlier. A scope that never rendered inputs, like
 * one built for a dig that has no view yet, keeps its written arguments.
 * @param {object|undefined} scope - The inputs scope, with `args` and maybe `inputs`.
 * @returns {object|undefined} The scope with `args` read from its inputs.
 * @example
 * const scope = {args: ['string'], inputs: [{value: 'number'}]};
 * liveScope(scope).args; // ['number']
 * @example
 * liveScope({args: ['string']}).args; // ['string']
 */
export function liveScope(scope) {
  if (scope === undefined || scope.inputs === undefined) {
    return scope;
  }
  const args = scope.inputs.map((input) => input.value);
  return {...scope, args};
}
