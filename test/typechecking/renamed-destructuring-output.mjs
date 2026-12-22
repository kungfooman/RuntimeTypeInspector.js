
// Destructured parameters with a default are checked through the variables

// the pattern declares, never through the property keys that select them.

/**
 * @param {{ a: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
function renamed({
  a: x
} = {
  a: 1
}) {
  if (!inspectType(x, "number", 'renamed', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x + x;
}
registerClass(renamed, 'renamed');

/**
 * @param {{ a?: number; }} [param0] - The param0.
 * @returns {number} The result.
 */

function renamedWithDefault({
  a: x = 2
} = {}) {
  if (!inspectType(x, {
    "type": "atom",
    "atomType": "number",
    "optional": true
  }, 'renamedWithDefault', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(renamedWithDefault, 'renamedWithDefault');

/**
 * @param {{ a: number; b: string; }} [param0] - The param0.
 * @returns {string} The result.
 */

function swapped({
  a: b,
  b: a
} = {
  a: 1,
  b: 'one'
}) {
  if (!inspectType(b, "number", 'swapped', 'param0')) {
    youCanAddABreakpointHere();
  }
  if (!inspectType(a, "string", 'swapped', 'param0')) {
    youCanAddABreakpointHere();
  }
  return a + b;
}
registerClass(swapped, 'swapped');

/**
 * @param {{ a?: { b: number; }; }} [param0] - The param0.
 * @returns {number} The result.
 */

function nested({
  a: {
    b: x
} = {
    b: 3
  }
} = {}) {
  if (!inspectType(x, "number", 'nested', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(nested, 'nested');

/**
 * @param {{ a: [number, string]; }} [param0] - The param0.
 * @returns {string} The result.
 */

function nestedTuple({
  a: [, x]
} = {
  a: [1, 'one']
}) {
  if (!inspectType(x, "string", 'nestedTuple', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(nestedTuple, 'nestedTuple');

/**
 * @param {number[]} [param0] - The param0.
 * @returns {number} The result.
 */

function arrayHole([, x] = [1, 2]) {
  if (!inspectType(x, "number", 'arrayHole', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(arrayHole, 'arrayHole');

/**
 * @param {{ a: number; b: number; }} [param0] - The param0.
 * @returns {number} The result.
 */

const renamedArrow = (...rtiOverloadRest) => {
  const rtiOverloadStore = [...rtiOverloadRest];
  return (({
    a: x,
...others
} = {
    a: 1,
    b: 2
  }) => {
    if (!inspectType(rtiOverloadStore[0], {
      "type": "object",
      "properties": {
        "a": "number",
        "b": "number"
      },
      "optional": true
    }, 'renamedArrow', 'param0')) {
      youCanAddABreakpointHere();
    }
    return x + others.b;
  }
  )(...rtiOverloadRest);
};

/**
 * @template {string} Name - The name to echo.
 * @param {{ name: Name; }} param0 - The param0.
 * @returns {Name} The result.
 */

function renamedTemplate({
  name: label
} = {
  name: /** @type {Name} */ ('none')
}) {
  const rtiTemplates = {
    "Name": "string"
  };
  if (!inspectTypeWithTemplates(label, "Name", 'renamedTemplate', 'param0', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return label;
}
registerClass(renamedTemplate, 'renamedTemplate');
const a = 'b';

/**
 * A computed key is a runtime value, so the passed argument is checked as a
 * whole instead of mistaking it for the property named like the key variable.
 * @param {{ a: number; b: string; }} [param0] - The param0.
 * @returns {string} The result.
 */

function computedKey({
  [a]: x
} = {
  a: 1,
  b: 'one'
}) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "a": "number",
      "b": "string"
    },
    "optional": true
  }, 'computedKey', 'param0')) {
    youCanAddABreakpointHere();
  }
  return x;
}
registerClass(computedKey, 'computedKey');
renamed(); // ok

renamed({
  a: 10
}); // ok

renamedWithDefault(); // ok

renamedWithDefault({}); // ok

swapped(); // ok

swapped({
  a: 2,
  b: 'two'
}); // ok

nested(); // ok

nested({
  a: {
    b: 4
  }
}); // ok

nestedTuple(); // ok

nestedTuple({
  a: [2, 'two']
}); // ok

arrayHole(); // ok

arrayHole([3, 4]); // ok

renamedArrow(); // ok

renamedArrow({
  a: 3,
  b: 4
}); // ok

renamedTemplate({
  name: 'some'
}); // ok

computedKey(); // ok

computedKey({
  a: 2,
  b: 'two'
}); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
renamed({
  a: 'renamed'
});
// @ts-expect-error

renamedWithDefault({
  a: 'renamedWithDefault'
});
// @ts-expect-error

swapped({
  a: 'swapped',
  b: 'two'
});
// @ts-expect-error

nested({
  a: {
    b: 'nested'
  }
});
// @ts-expect-error

nestedTuple({
  a: [2, 3]
});
// @ts-expect-error

arrayHole([3, 'arrayHole']);
// @ts-expect-error

renamedArrow({
  a: 'renamedArrow',
  b: 4
});
// @ts-expect-error

renamedTemplate({
  name: 5
});
// @ts-expect-error

computedKey({
  a: 2,
  b: 3
});
