import {declaresBinding   } from './declaresBinding.js';
import {declarationInScope} from './declarationInScope.js';
/**
 * Resolves a bare type name to a live in-scope binding expression.
 *
 * Walks `parents` (root-first, like `locateObjectOwner`) collecting
 * lexical declarations visible at `node`: `import {X}`, top-level and
 * nested `function X`, `class X`, `const/let/var X = ...`. Inner scopes
 * shadow outer ones; the nearest declaration wins. Returns the source
 * text of a reference expression valid at the check site, or undefined
 * when nothing usable is in scope.
 *
 * A shadowing parameter or `catch` binding hides every outer declaration:
 * the emitted `ref` would read the argument (a value, never a
 * constructor), so resolution fails closed to the name fallback.
 * Only bare identifiers resolve (`Vec`, not `NS.Vec`, not `a.b`): member
 * expressions would need scope-aware base resolution plus a guarantee the
 * property read is side-effect free, which this pass does not attempt.
 * Destructured `const {Vec} = require(...)` still declares `Vec`, so it
 * resolves like any other binding.
 * @param {object[]} parents - The ancestor chain, root-first (like
 * `locateObjectOwner`): the caller walks outward from the check site, so
 * inner shadowing wins.
 * @param {object} node - The function node carrying the check.
 * @param {string} name - Bare type name from JSDoc.
 * @returns {string|undefined} Reference expression or undefined.
 * @example
 * resolveTypeBinding([{type: 'Program', body: []}], {type: 'X'}, 'Vec'); // undefined
 */
function resolveTypeBinding(parents, node, name) {
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) {
    return undefined;
  }
  const idx = parents.findLastIndex((_) => _ === node);
  if (idx === -1) {
    return undefined;
  }
  // A parameter shadows every outer binding at runtime (the emitted
  // `ref` would read the argument, not the class), and a `catch` binding
  // shadows within its block the same way: either one hides the name, so
  // resolution fails closed to the name fallback. Every scope between the
  // check site and the program counts, since shadowing hides the name no
  // matter how deep it sits.
  for (let i = idx; i >= 0; i--) {
    const holder = parents[i];
    if (holder && typeof holder.type === 'string') {
      const params = Array.isArray(holder.params) ? holder.params : [];
      const shadows = params.some((param) => declaresBinding(param, name));
      if (shadows === true) {
        return undefined;
      }
      if (holder.type === 'CatchClause' && declaresBinding(holder.param, name)) {
        return undefined;
      }
    }
  }
  // Innermost scope first: walk from the check site outward.
  for (let i = idx; i >= 0; i--) {
    const scope = parents[i];
    if (!scope || typeof scope.type !== 'string') {
      continue;
    }
    // Block-level declarations: const/let/var/function/class in any block,
    // plus import bindings at program top (same statement scan).
    const found = declarationInScope(scope, name);
    if (found) {
      return found;
    }
  }
  return undefined;
}
export {resolveTypeBinding};
