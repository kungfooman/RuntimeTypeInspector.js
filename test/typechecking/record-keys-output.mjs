registerTypedef('Role', {
  "type": "union",
  "members": [
    "\"admin\"",
    "\"user\"",
    "\"guest\""
  ]
});
registerTypedef('Entry', {
  "type": "object",
  "properties": {
    "name": "string",
    "size": "number",
    "id": "number"
  }
});
registerTypedef('Editable', {
  "type": "union",
  "members": [
    "'name'",
    "'size'"
  ]
});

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
  if (!inspectType(byIndex, {
    "type": "record",
    "key": "number",
    "val": "string",
    "optional": false
  }, 'takeIndexed', 'byIndex')) {
    youCanAddABreakpointHere();
  }
  return byIndex;
}
registerClass(takeIndexed, 'takeIndexed');
takeIndexed({
  0: 'a'
}); // ok

// @ts-expect-error: named key for a numeric index signature

 // ok

// @ts-expect-error: named key for a numeric index signature
takeIndexed({
  a: 'x'
});
// @ts-expect-error: number value for a string-valued record

takeIndexed({
  0: 1
});

/**
 * @param {Record<string, number>} byName - String-indexed entries.
 */

function takeNamed(byName) {
  if (!inspectType(byName, {
    "type": "record",
    "key": "string",
    "val": "number",
    "optional": false
  }, 'takeNamed', 'byName')) {
    youCanAddABreakpointHere();
  }
  return byName;
}
registerClass(takeNamed, 'takeNamed');
takeNamed({
  a: 1
}); // ok

// @ts-expect-error: string value for a number-valued record

 // ok

// @ts-expect-error: string value for a number-valued record
takeNamed({
  a: 'x'
});

/**
 * @typedef {"admin" | "user" | "guest"} Role
 */


/**
 * @param {Record<Role, boolean>} permissions - Per-role flags.
 */


/**
 * @typedef {"admin" | "user" | "guest"} Role
 */

/**
 * @param {Record<Role, boolean>} permissions - Per-role flags.
 */
function takeRoles(permissions) {
  if (!inspectType(permissions, {
    "type": "record",
    "key": "Role",
    "val": "boolean",
    "optional": false
  }, 'takeRoles', 'permissions')) {
    youCanAddABreakpointHere();
  }
  return permissions;
}
registerClass(takeRoles, 'takeRoles');
takeRoles({
  admin: true,
  user: true,
  guest: false
}); // ok

// @ts-expect-error: unknown role flag

 // ok

// @ts-expect-error: unknown role flag
takeRoles({
  admin: true,
  root: false
});
takeRoles({
  admin: true,
  user: true,

  // @ts-expect-error: unknown role flag next to a complete set
  root: false,
  guest: true,
});
// @ts-expect-error: two roles are missing

takeRoles({
  admin: true
});

/**
 * @param {Partial<Record<Role, boolean>>} permissions - Any of the flags.
 */

function takeSomeRoles(permissions) {
  if (!inspectType(permissions, {
    "type": "reference",
    "name": "Partial",
    "args": [
      {
        "type": "record",
        "key": "Role",
        "val": "boolean"
      }
    ],
    "optional": false
  }, 'takeSomeRoles', 'permissions')) {
    youCanAddABreakpointHere();
  }
  return permissions;
}
registerClass(takeSomeRoles, 'takeSomeRoles');
takeSomeRoles({}); // ok

takeSomeRoles({
  user: true
}); // ok


/**
 * @param {Pick<Record<Role, boolean>, 'admin'>} permissions - One flag.
 */

function takeAdmin(permissions) {
  if (!inspectType(permissions, {
    "type": "reference",
    "name": "Pick",
    "args": [
      {
        "type": "record",
        "key": "Role",
        "val": "boolean"
      },
      "'admin'"
    ],
    "optional": false
  }, 'takeAdmin', 'permissions')) {
    youCanAddABreakpointHere();
  }
  return permissions;
}
registerClass(takeAdmin, 'takeAdmin');
takeAdmin({
  admin: true
}); // ok

// @ts-expect-error: the picked key is still required

 // ok

// @ts-expect-error: the picked key is still required
takeAdmin({});

/**
 * @param {Record<number | 'size', string>} list - Entries and a size.
 */

function takeSized(list) {
  if (!inspectType(list, {
    "type": "record",
    "key": {
      "type": "union",
      "members": [
        "number",
        "'size'"
      ]
    },
    "val": "string",
    "optional": false
  }, 'takeSized', 'list')) {
    youCanAddABreakpointHere();
  }
  return list;
}
registerClass(takeSized, 'takeSized');
takeSized({
  0: 'first',
  size: 'one'
}); // ok

// @ts-expect-error: the size is missing

 // ok

// @ts-expect-error: the size is missing
takeSized({
  0: 'first'
});

/**
 * @param {Record<Role, boolean>} permissions - Destructured with a default.
 */

function takeUnpacked({
  admin: isAdmin
} = inspectDefault({
  admin: true,
  user: true,
  guest: true
}, {
  "type": "record",
  "key": "Role",
  "val": "boolean",
  "optional": false
}, [], 'takeUnpacked', 'permissions')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], {
    "type": "record",
    "key": "Role",
    "val": "boolean",
    "optional": false
  }, 'takeUnpacked', 'permissions')) {
    youCanAddABreakpointHere();
  }
  return isAdmin;
}
registerClass(takeUnpacked, 'takeUnpacked');
takeUnpacked(); // ok

// @ts-expect-error: the pattern does not name them, but they are missing

 // ok

// @ts-expect-error: the pattern does not name them, but they are missing
takeUnpacked({
  admin: true
});
export {takeRoles, takeSomeRoles, takeAdmin, takeSized, takeUnpacked};


/**
 * @typedef {{name: string, size: number, id: number}} Entry
 * @typedef {'name' | 'size'} Editable
 */


/**
 * @param {Pick<Entry, Exclude<keyof Entry, 'id'>>} entry - All but the id.
 */


/**
 * @typedef {{name: string, size: number, id: number}} Entry
 * @typedef {'name' | 'size'} Editable
 */

/**
 * @param {Pick<Entry, Exclude<keyof Entry, 'id'>>} entry - All but the id.
 */
function takeDraft(entry) {
  if (!inspectType(entry, {
    "type": "reference",
    "name": "Pick",
    "args": [
      "Entry",
      {
        "type": "reference",
        "name": "Exclude",
        "args": [
          {
            "type": "keyof",
            "argument": "Entry"
          },
          "'id'"
        ]
      }
    ],
    "optional": false
  }, 'takeDraft', 'entry')) {
    youCanAddABreakpointHere();
  }
  return entry;
}
registerClass(takeDraft, 'takeDraft');
takeDraft({
  name: 'a',
  size: 1
}); // ok

// @ts-expect-error: the size is missing

 // ok

// @ts-expect-error: the size is missing
takeDraft({
  name: 'a'
});

/**
 * @param {Pick<Entry, Editable | 'id'>} entry - Names mixed with a name list.
 */

function takeEntry(entry) {
  if (!inspectType(entry, {
    "type": "reference",
    "name": "Pick",
    "args": [
      "Entry",
      {
        "type": "union",
        "members": [
          "Editable",
          "'id'"
        ]
      }
    ],
    "optional": false
  }, 'takeEntry', 'entry')) {
    youCanAddABreakpointHere();
  }
  return entry;
}
registerClass(takeEntry, 'takeEntry');
takeEntry({
  name: 'a',
  size: 1,
  id: 2
}); // ok

// @ts-expect-error: the listed names are missing

 // ok

// @ts-expect-error: the listed names are missing
takeEntry({
  id: 2
});
export {takeDraft, takeEntry};
