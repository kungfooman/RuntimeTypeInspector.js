registerTypedef('Bag', {
  "type": "object",
  "properties": {
    "a": "number"
  }
});
registerTypedef('Pair', {
  "type": "tuple",
  "elements": [
    "number",
    "number"
  ]
});

// The passed argument is checked as a whole, so the verdict never depends on

// what the pattern happens to name. An absent argument is always fine, the

// default stands in for it.

/**
 * @typedef {object} Bag
 * @property {number} a - The amount.
 */
/** @typedef {[number, number]} Pair */

/**
 * @param {{ bag: Bag; }} [param0] - The param0.
 * @returns {number} The result.
 */
function nestedTypedef({
  bag: {
    a: x
}
} = inspectDefault({
  bag: {
    a: 1
  }
}, {
  "type": "object",
  "properties": {
    "bag": "Bag"
  },
  "optional": true
}, [], 'nestedTypedef', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "bag": "Bag"
    },
    "optional": true
  }, 'nestedTypedef', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(nestedTypedef, 'nestedTypedef');

/**
 * The documented type is not marked optional, the default makes it so.
 * @param {Bag} param0 - The param0.
 * @returns {number} The result.
 */

function requiredTypedef({
  a: x
} = inspectDefault({
  a: 1
}, "Bag", [], 'requiredTypedef', 'param0')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], "Bag", 'requiredTypedef', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(requiredTypedef, 'requiredTypedef');

/**
 * @param {Pair} [param0] - The param0.
 * @returns {number} The result.
 */

function tupleTypedef([x, y] = inspectDefault([1, 2], {
  "type": "atom",
  "atomType": "Pair",
  "optional": true
}, [], 'tupleTypedef', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "atom",
    "atomType": "Pair",
    "optional": true
  }, 'tupleTypedef', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x + y;
}
registerClass(tupleTypedef, 'tupleTypedef');

/**
 * @param {{ 'a-b': number; "c": string; 0: boolean; }} [param0] - The param0.
 * @returns {number} The result.
 */

function literalKeys({
  'a-b': x,
  c,
  0: y
} = inspectDefault({
  'a-b': 1,
  c: 'one',
  0: true
}, {
  "type": "object",
  "properties": {
    "0": "boolean",
    "a-b": "number",
    "c": "string"
  },
  "optional": true
}, [], 'literalKeys', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "0": "boolean",
      "a-b": "number",
      "c": "string"
    },
    "optional": true
  }, 'literalKeys', 'param0')) {
    youCanAddABreakpointHere();
  }
  return y ? x : c.length;
}
registerClass(literalKeys, 'literalKeys');

/**
 * @param {{ a: number; }} [param0] - The param0.
 * @returns {number} The result.
 */

function computedLiteral({
  ['a']: x
} = inspectDefault({
  a: 1
}, {
  "type": "object",
  "properties": {
    "a": "number"
  },
  "optional": true
}, [], 'computedLiteral', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number"
    },
    "optional": true
  }, 'computedLiteral', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(computedLiteral, 'computedLiteral');

/**
 * @param {[first: number, second?: string]} [param0] - The param0.
 * @returns {string} The result.
 */

function labelledTuple([x, y = inspectDefault('none', {
  "type": "tuple",
  "elements": [
    {
      "type": "tupleMember",
      "name": "first",
      "elementType": "number"
    },
    {
      "type": "tupleMember",
      "name": "second",
      "elementType": "string",
      "optional": true
    }
  ],
  "optional": true
}, [1], 'labelledTuple', 'param0')] = inspectDefault([1], {
  "type": "tuple",
  "elements": [
    {
      "type": "tupleMember",
      "name": "first",
      "elementType": "number"
    },
    {
      "type": "tupleMember",
      "name": "second",
      "elementType": "string",
      "optional": true
    }
  ],
  "optional": true
}, [], 'labelledTuple', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "tuple",
    "elements": [
      {
        "type": "tupleMember",
        "name": "first",
        "elementType": "number"
      },
      {
        "type": "tupleMember",
        "name": "second",
        "elementType": "string",
        "optional": true
      }
    ],
    "optional": true
  }, 'labelledTuple', 'param0')) {
    youCanAddABreakpointHere();
  }
  return y + x;
}
registerClass(labelledTuple, 'labelledTuple');

/**
 * @param {[number, ...string[]]} [param0] - The param0.
 * @returns {number} The result.
 */

function tupleRest([x, ...others] = inspectDefault([1], {
  "type": "tuple",
  "elements": [
    "number",
    {
      "type": "rest",
      "annotation": {
        "type": "array",
        "elementType": "string"
      }
    }
  ],
  "optional": true
}, [], 'tupleRest', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "tuple",
    "elements": [
      "number",
      {
        "type": "rest",
        "annotation": {
          "type": "array",
          "elementType": "string"
        }
      }
    ],
    "optional": true
  }, 'tupleRest', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x + others.length;
}
registerClass(tupleRest, 'tupleRest');

/**
 * @param {{ a: number; b: number; }} [param0] - The param0.
 * @returns {number} The result.
 */

function objectRest({
  a: x,
...others
} = inspectDefault({
  a: 1,
  b: 2
}, {
  "type": "object",
  "properties": {
    "a": "number",
    "b": "number"
  },
  "optional": true
}, [], 'objectRest', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number",
      "b": "number"
    },
    "optional": true
  }, 'objectRest', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x + others.b;
}
registerClass(objectRest, 'objectRest');

/**
 * @param {{ bag: Bag; }} [param0] - The param0.
 * @returns {number} The result.
 */

const nestedArrow = (...rtiOverloadRest) => {
  const rtiOverloadStore = [...rtiOverloadRest];
  return (({
    bag: {
      a: x
  }
} = inspectDefault({
    bag: {
      a: 1
    }
  }, {
    "type": "object",
    "properties": {
      "bag": "Bag"
    },
    "optional": true
  }, [], 'nestedArrow', 'param0')) => {

  if (!inspectType(rtiOverloadStore[0], {
    "type": "object",
    "properties": {
      "bag": "Bag"
    },
    "optional": true
  }, 'nestedArrow', 'param0')) {
    youCanAddABreakpointHere();
  }
    return x;
  }
  )(...rtiOverloadRest);
};

/**
 * @param {{ a: number; b: string; }} [param0] - The param0.
 * @returns {number} The result.
 */

function unnamedProperty({
  a: x
} = inspectDefault({
  a: 1,
  b: 'one'
}, {
  "type": "object",
  "properties": {
    "a": "number",
    "b": "string"
  },
  "optional": true
}, [], 'unnamedProperty', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number",
      "b": "string"
    },
    "optional": true
  }, 'unnamedProperty', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(unnamedProperty, 'unnamedProperty');

/**
 * @param {{ a: number; }} param0 - The param0.
 * @returns {number} The result.
 */

function emptyPattern({} = inspectDefault({
  a: 1
}, {
  "type": "object",
  "properties": {
    "a": "number"
  },
  "optional": false
}, [], 'emptyPattern', 'param0')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number"
    },
    "optional": false
  }, 'emptyPattern', 'param0')) {
    youCanAddABreakpointHere();
  }
  return 1;
}
registerClass(emptyPattern, 'emptyPattern');

/**
 * An array type promises no length, so missing elements are fine.
 * @param {number[]} [param0] - The param0.
 * @returns {number} The result.
 */

function shortArray([x, y] = inspectDefault([1, 2], {
  "type": "array",
  "elementType": "number",
  "optional": true
}, [], 'shortArray', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "array",
    "elementType": "number",
    "optional": true
  }, 'shortArray', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x ?? y;
}
registerClass(shortArray, 'shortArray');

/**
 * @param {{ 'a\tb': number; 'it\'s': string; }} param0 - The param0.
 * @returns {string} The result.
 */

function escapedKeys({
  'a\tb': x,
  'it\'s': y
}) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a\tb": "number",
      "it's": "string"
    },
    "optional": false
  }, 'escapedKeys', 'param0')) {
    youCanAddABreakpointHere();
  }
  return y + x;
}
registerClass(escapedKeys, 'escapedKeys');
nestedTypedef(); // ok

nestedTypedef({
  bag: {
    a: 10
  }
}); // ok

requiredTypedef(); // ok

requiredTypedef(undefined); // ok

requiredTypedef({
  a: 10
}); // ok

tupleTypedef(); // ok

tupleTypedef([3, 4]); // ok

literalKeys(); // ok

literalKeys({
  'a-b': 10,
  c: 'two',
  0: false
}); // ok

computedLiteral(); // ok

computedLiteral({
  a: 10
}); // ok

labelledTuple(); // ok

labelledTuple([10]); // ok

labelledTuple([10, 'two']); // ok

tupleRest(); // ok

tupleRest([10, 'two', 'three']); // ok

objectRest(); // ok

objectRest({
  a: 10,
  b: 20
}); // ok

nestedArrow(); // ok

nestedArrow({
  bag: {
    a: 10
  }
}); // ok

unnamedProperty({
  a: 10,
  b: 'two'
}); // ok

emptyPattern({
  a: 10
}); // ok

shortArray([]); // ok

shortArray([10]); // ok

escapedKeys({
  'a\tb': 10,
  "it's": 'two'
}); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
nestedTypedef({
  bag: {
    a: 'nestedTypedef'
  }
});
// @ts-expect-error

requiredTypedef({
  a: 'requiredTypedef'
});
// @ts-expect-error

tupleTypedef([3, 'tupleTypedef']);
// @ts-expect-error

literalKeys({
  'a-b': 'literalKeys',
  c: 'two',
  0: false
});
// @ts-expect-error

literalKeys({
  'a-b': 10,
  c: 'two',
  0: 'literalKeys'
});
// @ts-expect-error

computedLiteral({
  a: 'computedLiteral'
});
// @ts-expect-error

labelledTuple([10, 20]);
// @ts-expect-error

tupleRest([10, 'two', 3]);
// @ts-expect-error

objectRest({
  a: 10,
  b: 'objectRest'
});
// @ts-expect-error

nestedArrow({
  bag: {
    a: 'nestedArrow'
  }
});
// @ts-expect-error

unnamedProperty({
  a: 10,
  b: 20
});
// @ts-expect-error

unnamedProperty({
  a: 10
});
// @ts-expect-error

unnamedProperty({
  a: 10,
  b: 'two',
  c: 'excess'
});
// @ts-expect-error

emptyPattern({
  a: 'emptyPattern'
});
// @ts-expect-error

shortArray([10, 20, 'shortArray']);
// @ts-expect-error

escapedKeys({
  'a\tb': 'escapedKeys',
  "it's": 'two'
});
