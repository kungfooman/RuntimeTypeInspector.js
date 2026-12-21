/**
 * Names the bare alias click the sidebar must not specialize, because
 * clicking `PartialTodo` in `const partial: PartialTodo` names no arguments:
 * the alias declares no parameters, so there is nothing to fill and the view
 * stays on the resolved shape with no Inputs section. JSDoc typedefs spell
 * their parameters on the sibling template tag, so a typedef without a
 * template is plain the same way a parameterless `type` alias is. Only a
 * reference that spells its own arguments (`Partial<Todo>`) or a name that
 * declares parameters (`Double`) opens inputs, while interfaces and missing
 * symbols keep their existing paths.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Symbol|undefined} symbol - The named handle, if any.
 * @returns {boolean} True when the name is a type alias with no parameters.
 * @example
 * isPlainAlias(ts, partialTodo); // returns true
 * @example
 * isPlainAlias(ts, double); // returns false, Double declares Value
 */
import {typedefTypeParameters} from './typedefTypeParameters.js';
export function isPlainAlias(ts, symbol) {
  if (symbol === undefined) {
    return false;
  }
  const declarations = symbol.getDeclarations() ?? [];
  const first = declarations.length === 0 ? undefined : declarations[0];
  const params = typedefTypeParameters(ts, first);
  if (params === undefined) {
    return false;
  }
  return params.length === 0;
}
