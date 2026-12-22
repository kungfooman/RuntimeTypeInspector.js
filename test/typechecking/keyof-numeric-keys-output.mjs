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
export {plainKey, utilityKey, omittedKey, sharedKey, escapedKey, recordKeys, indexedValue};
