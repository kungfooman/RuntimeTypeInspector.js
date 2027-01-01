/**
 * `Record<number, ...>` accepts canonical numeric keys: at runtime every
 * object key is a string, so tsc's `0` arrives as `'0'`. Non-numeric keys
 * and wrong values still fail. Every throwing call carries
 * `@ts-expect-error`, so a tsc-strict run is green if and only if each
 * directive is consumed and nothing else errors; `*-errors.json` pins the
 * same sequence for RTI.
 */
/**
 * @param {Record<number, string>} byIndex - Number-indexed entries.
 */
function takeIndexed(byIndex) {
  return byIndex;
}
takeIndexed({0: 'a'}); // ok
// @ts-expect-error: named key for a numeric index signature
takeIndexed({a: 'x'});
// @ts-expect-error: number value for a string-valued record
takeIndexed({0: 1});
/**
 * @param {Record<string, number>} byName - String-indexed entries.
 */
function takeNamed(byName) {
  return byName;
}
takeNamed({a: 1}); // ok
// @ts-expect-error: string value for a number-valued record
takeNamed({a: 'x'});
/**
 * @typedef {"admin" | "user" | "guest"} Role
 */
/**
 * @param {Record<Role, boolean>} permissions - Per-role flags.
 */
function takeRoles(permissions) {
  return permissions;
}
takeRoles({admin: true, user: true, guest: false}); // ok
// @ts-expect-error: unknown role flag
takeRoles({admin: true, root: false});
takeRoles({
  admin: true,
  user: true,
  // @ts-expect-error: unknown role flag next to a complete set
  root: false,
  guest: true,
});
// @ts-expect-error: two roles are missing
takeRoles({admin: true});
/**
 * @param {Partial<Record<Role, boolean>>} permissions - Any of the flags.
 */
function takeSomeRoles(permissions) {
  return permissions;
}
takeSomeRoles({}); // ok
takeSomeRoles({user: true}); // ok
/**
 * @param {Pick<Record<Role, boolean>, 'admin'>} permissions - One flag.
 */
function takeAdmin(permissions) {
  return permissions;
}
takeAdmin({admin: true}); // ok
// @ts-expect-error: the picked key is still required
takeAdmin({});
/**
 * @param {Record<number | 'size', string>} list - Entries and a size.
 */
function takeSized(list) {
  return list;
}
takeSized({0: 'first', size: 'one'}); // ok
// @ts-expect-error: the size is missing
takeSized({0: 'first'});
/**
 * @param {Record<Role, boolean>} permissions - Destructured with a default.
 */
function takeUnpacked({admin: isAdmin} = {admin: true, user: true, guest: true}) {
  return isAdmin;
}
takeUnpacked(); // ok
// @ts-expect-error: the pattern does not name them, but they are missing
takeUnpacked({admin: true});
export {takeRoles, takeSomeRoles, takeAdmin, takeSized, takeUnpacked};
/**
 * @typedef {{name: string, size: number, id: number}} Entry
 * @typedef {'name' | 'size'} Editable
 */
/**
 * @param {Pick<Entry, Exclude<keyof Entry, 'id'>>} entry - All but the id.
 */
function takeDraft(entry) {
  return entry;
}
takeDraft({name: 'a', size: 1}); // ok
// @ts-expect-error: the size is missing
takeDraft({name: 'a'});
/**
 * @param {Pick<Entry, Editable | 'id'>} entry - Names mixed with a name list.
 */
function takeEntry(entry) {
  return entry;
}
takeEntry({name: 'a', size: 1, id: 2}); // ok
// @ts-expect-error: the listed names are missing
takeEntry({id: 2});
export {takeDraft, takeEntry};
