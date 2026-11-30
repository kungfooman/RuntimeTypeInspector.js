/**
 * Whether any prototype in `value`'s chain was built by a constructor
 * named `name`: same-realm `instanceof` fails across realms (each realm
 * owns its constructors), but the chain itself survives `vm` and
 * worker boundaries, so a foreign `class MyArr extends Array` still
 * shows `Array` one level up. Failed reads (revoked proxies, throwing
 * getters) fail closed. Depth is bounded: real chains are short, and a
 * cyclic prototype (only settable via `__proto__` tampering) must not
 * hang validation. Exact-name matching only: renames are the
 * transpiler's job (it emits the live binding as `ref`), not a runtime
 * string heuristic.
 * @param {*} value - The value whose chain to walk.
 * @param {string} name - The constructor name to look for.
 * @returns {boolean} True when some chain link names `name`.
 * @example
 * chainMatchesName([1, 2], 'Array'); // true
 * chainMatchesName({}, 'Array'); // false
 */
function chainMatchesName(value, name) {
  if ((value === null || value === undefined) || typeof name !== 'string') {
    return false;
  }
  try {
    let proto = Object.getPrototypeOf(value);
    for (let i = 0; i < 32 && proto !== null; i++) {
      let ctor;
      try {
        ctor = proto.constructor;
      } catch {
        return false;
      }
      if (typeof ctor === 'function' && ctor.name === name) {
        return true;
      }
      proto = Object.getPrototypeOf(proto);
    }
  } catch {
    return false;
  }
  return false;
}
export {chainMatchesName};
