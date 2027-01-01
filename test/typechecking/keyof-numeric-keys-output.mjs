registerTypedef('Mixed', {
  "type": "object",
  "properties": {
    "0": "string",
    "1": "string",
    "a": "string"
  },
  "quotedKeys": [
    "1"
  ]
});
registerTypedef('Escaped', {
  "type": "object",
  "properties": {
    "0": "string",
    "it's": "string"
  }
});
registerTypedef('Holder', {
  "type": "object",
  "properties": {
    "pair": {
      "type": "union",
      "members": [
        "Mixed",
        "Escaped"
      ]
    },
    "one": {
      "type": "object",
      "properties": {
        "0": "string",
        "b": "string"
      }
    },
    "open": {
      "type": "union",
      "members": [
        "Mixed",
        "null"
      ],
      "optional": true
    }
  }
});
registerTypedef('Either', {
  "type": "union",
  "members": [
    "Left",
    "Right"
  ]
}, ["Left","Right"]);

/**
 * Keys written as numbers are numbers to `keyof` and quoted keys are text,
 * although both name the same property on a value.
 * @typedef {{0: string, '1': string, a: string}} Mixed
 * @typedef {{0: string, 'it\'s': string}} Escaped
 */
/** @param {keyof Mixed} key - Any key of the type. */
function plainKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": "Mixed",
    "optional": false
  }, 'plainKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(plainKey, 'plainKey');
plainKey(0); // ok

plainKey('1'); // ok

plainKey('a'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
plainKey('0');
// @ts-expect-error

plainKey(1);
/** @param {keyof Partial<Readonly<Mixed>>} key - Keys survive utility types. */

function utilityKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "reference",
      "name": "Partial",
      "args": [
        {
          "type": "reference",
          "name": "Readonly",
          "args": [
            "Mixed"
          ]
        }
      ]
    },
    "optional": false
  }, 'utilityKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(utilityKey, 'utilityKey');
utilityKey(0); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
utilityKey('0');
/** @param {keyof Required<Omit<Mixed, 'a'>>} key - Only the numeric names. */

function omittedKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "reference",
      "name": "Required",
      "args": [
        {
          "type": "reference",
          "name": "Omit",
          "args": [
            "Mixed",
            "'a'"
          ]
        }
      ]
    },
    "optional": false
  }, 'omittedKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(omittedKey, 'omittedKey');
omittedKey('1'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
omittedKey('a');
// @ts-expect-error

omittedKey(1);
/** @param {keyof Readonly<Mixed | Escaped>} key - Only the shared key. */

function sharedKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "reference",
      "name": "Readonly",
      "args": [
        {
          "type": "union",
          "members": [
            "Mixed",
            "Escaped"
          ]
        }
      ]
    },
    "optional": false
  }, 'sharedKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(sharedKey, 'sharedKey');
sharedKey(0); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
sharedKey('a');
/** @param {Pick<Escaped, 'it\'s'>} value - Escapes mean the same everywhere. */

function escapedKey(value) {
  if (!inspectType(value, {
    "type": "reference",
    "name": "Pick",
    "args": [
      "Escaped",
      "'it's'"
    ],
    "optional": false
  }, 'escapedKey', 'value')) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(escapedKey, 'escapedKey');
escapedKey({
  "it's": 'text'
}); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
escapedKey({
  "it's": 1
});
/** @param {Record<0 | 1, string>} value - Numeric literals as record keys. */

function recordKeys(value) {
  if (!inspectType(value, {
    "type": "record",
    "key": {
      "type": "union",
      "members": [
        0,
        1
      ]
    },
    "val": "string",
    "optional": false
  }, 'recordKeys', 'value')) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(recordKeys, 'recordKeys');
recordKeys({
  0: 'a',
  1: 'b',
}); // ok

recordKeys({
  0: 'a',

  // @ts-expect-error
  1: 2,
});
/** @param {Mixed[0]} value - The type of one numeric property. */

function indexedValue(value) {
  if (!inspectType(value, {
    "type": "indexedAccess",
    "index": 0,
    "object": "Mixed",
    "optional": false
  }, 'indexedValue', 'value')) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(indexedValue, 'indexedValue');
indexedValue('text'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
indexedValue(5);

/**
 * @typedef {{pair: Mixed | Escaped, one: {0: string, b: string}, open?: Mixed | null}} Holder
 */


/**
 * @template Left - The first alternative.
 * @template Right - The second alternative.
 * @typedef {Left | Right} Either
 */

/** @param {keyof Holder['pair']} key - A union behind a property. */


/**
 * @typedef {{pair: Mixed | Escaped, one: {0: string, b: string}, open?: Mixed | null}} Holder
 */

/**
 * @template Left - The first alternative.
 * @template Right - The second alternative.
 * @typedef {Left | Right} Either
 */
/** @param {keyof Holder['pair']} key - A union behind a property. */
function propertyKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "indexedAccess",
      "index": "'pair'",
      "object": "Holder"
    },
    "optional": false
  }, 'propertyKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(propertyKey, 'propertyKey');
propertyKey(0); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
propertyKey('a');
/** @param {keyof Partial<Holder['pair' | 'one']>} key - Several properties. */

function propertiesKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "reference",
      "name": "Partial",
      "args": [
        {
          "type": "indexedAccess",
          "index": {
            "type": "union",
            "members": [
              "'pair'",
              "'one'"
            ]
          },
          "object": "Holder"
        }
      ]
    },
    "optional": false
  }, 'propertiesKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(propertiesKey, 'propertiesKey');
propertiesKey(0); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
propertiesKey('b');
/** @param {keyof NonNullable<Holder['open']>} key - A nullable property. */

function presentKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "reference",
      "name": "NonNullable",
      "args": [
        {
          "type": "indexedAccess",
          "index": "'open'",
          "object": "Holder"
        }
      ]
    },
    "optional": false
  }, 'presentKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(presentKey, 'presentKey');
presentKey('1'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
presentKey(1);
/** @param {keyof Either<Mixed, {a: number}>} key - A generic union. */

function eitherKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "reference",
      "name": "Either",
      "args": [
        "Mixed",
        {
          "type": "object",
          "properties": {
            "a": "number"
          }
        }
      ]
    },
    "optional": false
  }, 'eitherKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(eitherKey, 'eitherKey');
eitherKey('a'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
eitherKey(0);
/** @param {keyof [string, number]} key - Positions and members of a list. */

function listKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "tuple",
      "elements": [
        "string",
        "number"
      ]
    },
    "optional": false
  }, 'listKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(listKey, 'listKey');
listKey(0); // ok

listKey('1'); // ok

listKey('length'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
listKey('2');
/** @param {keyof Record<string, number>} key - Any text. */

function recordKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "record",
      "key": "string",
      "val": "number"
    },
    "optional": false
  }, 'recordKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(recordKey, 'recordKey');
recordKey('anything'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
recordKey(0);
/** @param {keyof ({[index: number]: string} | {0: string, a: string})} key - Shared. */

function openKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": {
      "type": "union",
      "members": [
        {
          "type": "object",
          "indexSignatures": [
            {
              "type": "indexSignature",
              "indexType": "string",
              "indexParameters": [
                {
                  "type": "parameter",
                  "paramType": "number",
                  "name": "index"
                }
              ]
            }
          ]
        },
        {
          "type": "object",
          "properties": {
            "0": "string",
            "a": "string"
          }
        }
      ]
    },
    "optional": false
  }, 'openKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(openKey, 'openKey');
openKey(0); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
openKey('a');
/** Fields keep the kind they are written in. */

class Slots {
  0 = 'number';
  '1' = 'text';
}
registerClass(Slots, 'Slots');
registerTypedef('Slots', {
  "type": "object",
  "properties": {
    "0": "string",
    "1": "string"
  },
  "quotedKeys": [
    "1"
  ]
});
/** @param {keyof Slots} key - A field. */

function slotKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": "Slots",
    "optional": false
  }, 'slotKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(slotKey, 'slotKey');
slotKey(0); // ok

slotKey('1'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
slotKey('0');
// @ts-expect-error

slotKey(1);
/** A subclass has the fields and methods of its base as well. */

class NamedSlots extends Slots {
  title = 'slots';
}
registerClass(NamedSlots, 'NamedSlots');
registerTypedef('NamedSlots', {
  "type": "object",
  "properties": {
    "title": "string"
  }
});
/** @param {keyof NamedSlots} key - A field of either class. */

function namedSlotKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": "NamedSlots",
    "optional": false
  }, 'namedSlotKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(namedSlotKey, 'namedSlotKey');
namedSlotKey('title'); // ok

namedSlotKey(0); // ok

namedSlotKey('1'); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
namedSlotKey('missing');
export {
  NamedSlots,
  namedSlotKey,
  Slots,
  slotKey,
  listKey,
  recordKey,
  openKey,
  plainKey,
  utilityKey,
  omittedKey,
  sharedKey,
  escapedKey,
  recordKeys,
  indexedValue,
  propertyKey,
  propertiesKey,
  presentKey,
  eitherKey
};
