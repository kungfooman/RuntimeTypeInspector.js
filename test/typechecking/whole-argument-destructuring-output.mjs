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

// Some positions of a pattern have no type of their own: named types, rest

// elements, computed keys, labelled tuple members. Such a parameter is checked

// through the passed argument as a whole. An absent argument is always fine,

// the default stands in for it.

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
} = {
  bag: {
    a: 1
  }
}) {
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
} = {
  a: 1
}) {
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

function tupleTypedef([x, y] = [1, 2]) {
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
} = {
  'a-b': 1,
  c: 'one',
  0: true
}) {
  if (!inspectType(x, "number", 'literalKeys', 'param0')) {
    youCanAddABreakpointHere();
  }
  if (!inspectType(c, "string", 'literalKeys', 'param0')) {
    youCanAddABreakpointHere();
  }
  if (!inspectType(y, "boolean", 'literalKeys', 'param0')) {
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
} = {
  a: 1
}) {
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

function labelledTuple([x, y = 'none'] = [1]) {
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

function tupleRest([x, ...others] = [1]) {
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
} = {
  a: 1,
  b: 2
}) {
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
} = {
    bag: {
      a: 1
    }
  }) => {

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
