registerTypedef('Bag', {
  "type": "object",
  "properties": {
    "a": "number"
  }
});

// Defaults inside a destructured parameter are checked when they apply. The

// passed argument does not contain them, so they need a check of their own.

/**
 * @typedef {object} Bag
 * @property {number} a - The amount.
 */

/**
 * @param {{ a: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
function fittingDefaults({
  a: x = inspectDefault(1, "number", [], 'fittingDefaults', 'param0')
} = inspectDefault({
  a: 2
}, {
  "type": "object",
  "properties": {
    "a": "number"
  },
  "optional": true
}, [], 'fittingDefaults', 'param0')) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number"
    },
    "optional": true
  }, 'fittingDefaults', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(fittingDefaults, 'fittingDefaults');

/**
 * @param {{ a: number; }} param0 - The param0.
 * @returns {number} The result.
 */

function wrongDefault( // @ts-expect-error
{
  a: x
} = inspectDefault({
  a: 'wrongDefault'
}, {
  "type": "object",
  "properties": {
    "a": "number"
  },
  "optional": false
}, [], 'wrongDefault', 'param0')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number"
    },
    "optional": false
  }, 'wrongDefault', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(wrongDefault, 'wrongDefault');

/**
 * @param {{ a: number; b: string; }} param0 - The param0.
 * @returns {number} The result.
 */

function unnamedProperty( // @ts-expect-error
{
  a: x
} = inspectDefault({
  a: 1,
  b: 2
}, {
  "type": "object",
  "properties": {
    "a": "number",
    "b": "string"
  },
  "optional": false
}, [], 'unnamedProperty', 'param0')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number",
      "b": "string"
    },
    "optional": false
  }, 'unnamedProperty', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(unnamedProperty, 'unnamedProperty');

/**
 * @param {{ a?: number; }} param0 - The param0.
 * @returns {number} The result.
 */

function wrongInnerDefault( // @ts-expect-error
{
  a: x = inspectDefault('wrongInnerDefault', {
    "type": "atom",
    "atomType": "number",
    "optional": true
  }, [], 'wrongInnerDefault', 'param0')
}) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": {
        "type": "atom",
        "atomType": "number",
        "optional": true
      }
    },
    "optional": false
  }, 'wrongInnerDefault', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(wrongInnerDefault, 'wrongInnerDefault');

/**
 * @param {{ bag?: Bag; }} param0 - The param0.
 * @returns {number} The result.
 */

function nestedTypedef( // @ts-expect-error
{
  bag: {
    a: x
} = inspectDefault({
    a: 'nestedTypedef'
  }, {
    "type": "atom",
    "atomType": "Bag",
    "optional": true
  }, [], 'nestedTypedef', 'param0')
} = inspectDefault({}, {
  "type": "object",
  "properties": {
    "bag": {
      "type": "atom",
      "atomType": "Bag",
      "optional": true
    }
  },
  "optional": false
}, [], 'nestedTypedef', 'param0')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "bag": {
        "type": "atom",
        "atomType": "Bag",
        "optional": true
      }
    },
    "optional": false
  }, 'nestedTypedef', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(nestedTypedef, 'nestedTypedef');

/**
 * @param {{ bag?: Bag; }} param0 - The param0.
 * @returns {number} The result.
 */

function excessInnerDefault( // @ts-expect-error
{
  bag: {
    a: x
} = inspectDefault({
    a: 1,
    b: 2
  }, {
    "type": "atom",
    "atomType": "Bag",
    "optional": true
  }, [], 'excessInnerDefault', 'param0')
} = inspectDefault({}, {
  "type": "object",
  "properties": {
    "bag": {
      "type": "atom",
      "atomType": "Bag",
      "optional": true
    }
  },
  "optional": false
}, [], 'excessInnerDefault', 'param0')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "bag": {
        "type": "atom",
        "atomType": "Bag",
        "optional": true
      }
    },
    "optional": false
  }, 'excessInnerDefault', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(excessInnerDefault, 'excessInnerDefault');

/**
 * @param {[number, ...string[]]} param0 - The param0.
 * @returns {string} The result.
 */

const tupleArrow = (...rtiOverloadRest) => {
  const rtiOverloadStore = [...rtiOverloadRest];
  return ((
  // @ts-expect-error
[x, y = inspectDefault(5, {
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
    "optional": false
  }, [1], 'tupleArrow', 'param0')] = inspectDefault([1], {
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
    "optional": false
  }, [], 'tupleArrow', 'param0')) => {

  if (rtiOverloadStore[0] !== undefined && !inspectType(rtiOverloadStore[0], {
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
    "optional": false
  }, 'tupleArrow', 'param0')) {
    youCanAddABreakpointHere();
  }
    return y + x;
  }
  )(...rtiOverloadRest);
};

/**
 * @param {{ mode?: 'fast' | 'slow'; }} param0 - The param0.
 * @returns {string} The result.
 */

const literalArrow = (...rtiOverloadRest) => {
  const rtiOverloadStore = [...rtiOverloadRest];
  return ((
  // @ts-expect-error
{
    mode = inspectDefault('fats', {
      "type": "union",
      "members": [
        "'fast'",
        "'slow'"
      ],
      "optional": true
    }, [], 'literalArrow', 'param0')
} = inspectDefault({}, {
    "type": "object",
    "properties": {
      "mode": {
        "type": "union",
        "members": [
          "'fast'",
          "'slow'"
        ],
        "optional": true
      }
    },
    "optional": false
  }, [], 'literalArrow', 'param0')) => {

  if (rtiOverloadStore[0] !== undefined && !inspectType(rtiOverloadStore[0], {
    "type": "object",
    "properties": {
      "mode": {
        "type": "union",
        "members": [
          "'fast'",
          "'slow'"
        ],
        "optional": true
      }
    },
    "optional": false
  }, 'literalArrow', 'param0')) {
    youCanAddABreakpointHere();
  }
    return mode;
  }
  )(...rtiOverloadRest);
};
fittingDefaults(); // ok

fittingDefaults({
  a: 3
}); // ok

wrongDefault({
  a: 1
}); // ok, the wrong default does not apply

wrongInnerDefault({
  a: 1
}); // ok, the wrong default does not apply

wrongDefault(); // reports the default

unnamedProperty(); // reports the default

wrongInnerDefault({}); // reports the default

nestedTypedef(); // reports the default

excessInnerDefault(); // reports the default

tupleArrow(); // reports the default

literalArrow(); // reports the default

/** @param {Required<{size?: {width?: number}}>} options - The options. */

function requiredWrapper({

  // @ts-expect-error
  size: {
    width = inspectDefault('requiredWrapper', {
      "type": "reference",
      "name": "Required",
      "args": [
        {
          "type": "object",
          "properties": {
            "size": {
              "type": "object",
              "properties": {
                "width": {
                  "type": "atom",
                  "atomType": "number",
                  "optional": true
                }
              },
              "optional": true
            }
          }
        }
      ],
      "optional": false
    }, ["size","width"], 'requiredWrapper', 'options')
},
}) {
  if (!inspectType(arguments[0], {
    "type": "reference",
    "name": "Required",
    "args": [
      {
        "type": "object",
        "properties": {
          "size": {
            "type": "object",
            "properties": {
              "width": {
                "type": "atom",
                "atomType": "number",
                "optional": true
              }
            },
            "optional": true
          }
        }
      }
    ],
    "optional": false
  }, 'requiredWrapper', 'options')) {
    youCanAddABreakpointHere();
  }
  return width;
}
registerClass(requiredWrapper, 'requiredWrapper');
requiredWrapper({
  size: {},
}); // warns: the default behind the utility type applies

requiredWrapper({
  size: {
    width: 1,
  },
}); // ok

/** Defaults in methods, one level deeper than functions. */

class Panel {
  
  /**
   * @param {{size?: {width?: number}}} options - The options.
   * @returns {number} The width.
   */
  resize({

    // @ts-expect-error
    size: {
      width = inspectDefault('resize', {
        "type": "atom",
        "atomType": "number",
        "optional": true
      }, [], 'Panel#resize', 'options')
  } = inspectDefault({}, {
      "type": "object",
      "properties": {
        "width": {
          "type": "atom",
          "atomType": "number",
          "optional": true
        }
      },
      "optional": true
    }, [], 'Panel#resize', 'options'),
}) {
    if (!inspectType(arguments[0], {
      "type": "object",
      "properties": {
        "size": {
          "type": "object",
          "properties": {
            "width": {
              "type": "atom",
              "atomType": "number",
              "optional": true
            }
          },
          "optional": true
        }
      },
      "optional": false
    }, 'Panel#resize', 'options')) {
      youCanAddABreakpointHere();
    }
    return width;
  }
}
registerClass(Panel, 'Panel');
registerTypedef('Panel', {
  "type": "object",
  "properties": {
    "resize": "Function"
  }
});
const panel = new Panel();
panel.resize({}); // warns: the default applies

panel.resize({
  size: {
    width: 1,
  },
}); // ok
