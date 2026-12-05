/**
 * Collects the string keys a homomorphic mapped type would iterate over for
 * a runtime value: own property names plus inherited ones up the prototype
 * chain (class methods live on the prototype, but `keyof` still sees them),
 * stopping before `Object.prototype` whose members (`toString`, `valueOf`,
 * ...) never appear in `keyof`. The `constructor` link itself is skipped at
 * every prototype level, while a shadowing own `constructor` data property
 * is kept like any other own key. Arrays keep flat `Object.keys` semantics:
 * a homomorphic mapping over an array is an array type in tsc, so prototype
 * members like `push` must not become required numeric properties. Symbols
 * are never collected: materialized shapes are string-keyed.
 * @param {*} value - The runtime value to read keys from.
 * @returns {string[]} String keys, own first, then nearest prototype last.
 * @example
 * valueKeys({a: 1, b: 2});
 * // ['a', 'b']
 * valueKeys([1, 2]);
 * // ['0', '1']
 */
function valueKeys(value) {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    return [];
  }
  if (Array.isArray(value)) {
    return Object.keys(value);
  }
  const keys = [];
  const seen = new Set();
  const own = Object.getOwnPropertyNames(value);
  for (const key of own) {
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
  }
  let proto = Object.getPrototypeOf(value);
  while (proto !== null && proto !== Object.prototype) {
    const names = Object.getOwnPropertyNames(proto);
    for (const key of names) {
      if (key === 'constructor' || seen.has(key)) {
        continue;
      }
      seen.add(key);
      keys.push(key);
    }
    proto = Object.getPrototypeOf(proto);
  }
  return keys;
}
export {valueKeys};
