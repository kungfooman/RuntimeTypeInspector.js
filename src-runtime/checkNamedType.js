/**
 * The names each value already passed, or is being checked against.
 * @type {Map<any, Set<string>>}
 */
const passed = new Map();
/**
 * The same entries in the order they were added.
 * @type {[any, string][]}
 */
const added = [];
let nesting = 0;
/**
 * Checks a value against a named type once per top level check. An object
 * that contains itself is assumed to fit while it is being checked, which is
 * how `tsc` compares recursive types. The same goes for a type that only names
 * itself, which `tsc` treats as `any`. A failure forgets everything that was
 * added since, because those results may rest on the wrong assumption.
 * @param {*} value - The value to check.
 * @param {string|undefined} key - The type name with its arguments, or
 * undefined to check without remembering.
 * @param {() => boolean} check - Does the actual check.
 * @returns {boolean} Whether the value fits the type.
 * @example
 * const loop = {};
 * loop.next = loop;
 * const check = () => checkNamedType(loop.next, 'Item', check);
 * check(); // true
 */
function checkNamedType(value, key, check) {
  if (key === undefined) {
    return check();
  }
  let names = passed.get(value);
  if (names?.has(key)) {
    return true;
  }
  if (!names) {
    names = new Set();
    passed.set(value, names);
  }
  names.add(key);
  const start = added.length;
  added.push([value, key]);
  nesting++;
  let fits = false;
  try {
    fits = check();
  } finally {
    nesting--;
    if (!fits) {
      for (const [entry, name] of added.splice(start)) {
        passed.get(entry)?.delete(name);
      }
    }
    if (nesting === 0) {
      passed.clear();
      added.length = 0;
    }
  }
  return fits;
}
export {checkNamedType};
