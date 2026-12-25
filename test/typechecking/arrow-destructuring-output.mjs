registerTypedef('Bag', {
  "type": "object",
  "properties": {
    "a": "number"
  }
});

// Arrow functions have no `arguments` object, so checks that need the passed

// value read it from a wrapper that stores the arguments first.

/**
 * @typedef {object} Bag
 * @property {number} a - The amount.
 */

/**
 * @param {{ a: number; }} param0 - The param0.
 * @returns {number} The result.
 */
const renamedArrow = (rtiParam0, ...rtiOverloadRest) => {
  const rtiOverloadStore = [rtiParam0, ...rtiOverloadRest];
  return (({
    a: x
}) => {

  if (!inspectType(rtiOverloadStore[0], {
    "type": "object",
    "properties": {
      "a": "number"
    },
    "optional": false
  }, 'renamedArrow', 'param0')) {
    youCanAddABreakpointHere();
  }
    return x + x;
  }
  )(rtiParam0, ...rtiOverloadRest);
};

/**
 * @param {Bag} [param0] - The param0.
 * @returns {number} The result.
 */

const typedefArrow = (...rtiOverloadRest) => {
  const rtiOverloadStore = [...rtiOverloadRest];
  return (({
    a: x
} = inspectDefault({
    a: 1
  }, {
    "type": "atom",
    "atomType": "Bag",
    "optional": true
  }, [], 'typedefArrow', 'param0')) => {
    if (!inspectType(rtiOverloadStore[0], {
      "type": "atom",
      "atomType": "Bag",
      "optional": true
    }, 'typedefArrow', 'param0')) {
      youCanAddABreakpointHere();
    }
    return x;
  }
  )(...rtiOverloadRest);
};

/**
 * @param {number[]} param0 - The param0.
 * @param {string} label - The label.
 * @returns {string} The result.
 */

const arrayArrow = (rtiParam0, rtiParam1, ...rtiOverloadRest) => {
  const rtiOverloadStore = [rtiParam0, rtiParam1, ...rtiOverloadRest];
  return (([x], label) => {

  if (!inspectType(rtiOverloadStore[0], {
    "type": "array",
    "elementType": "number",
    "optional": false
  }, 'arrayArrow', 'param0')) {
    youCanAddABreakpointHere();
  }
  if (!inspectType(label, "string", 'arrayArrow', 'label')) {
    youCanAddABreakpointHere();
  }
    return label + x;
  }
  )(rtiParam0, rtiParam1, ...rtiOverloadRest);
};

/**
 * @param {Bag} param0 - The param0.
 * @returns {Promise<number>} The result.
 */

const asyncArrow = async (rtiParam0, ...rtiOverloadRest) => {
  const rtiOverloadStore = [rtiParam0, ...rtiOverloadRest];
  return (async ({
    a
}) => {
    if (!inspectType(rtiOverloadStore[0], "Bag", 'asyncArrow', 'param0')) {
      youCanAddABreakpointHere();
    }
    await null;
    return a;
  }
  )(rtiParam0, ...rtiOverloadRest);
};

/**
 * The inner arrow must not read the arguments of the function around it.
 * @param {string} text - An argument the inner arrow would mistake for its own.
 * @returns {(bag: Bag) => string} The inner arrow.
 */

function outer(text) {
  if (!inspectType(text, "string", 'outer', 'text')) {
    youCanAddABreakpointHere();
  }
  
  /**
   * @param {Bag} param0 - The param0.
   * @returns {string} The result.
   */
  const inner = (rtiParam0, ...rtiOverloadRest) => {
    const rtiOverloadStore = [rtiParam0, ...rtiOverloadRest];
    return (({
      a
  }) => {

    if (!inspectType(rtiOverloadStore[0], "Bag", 'inner', 'param0')) {
      youCanAddABreakpointHere();
    }
      return text + a;
    }
    )(rtiParam0, ...rtiOverloadRest);
  };
  return inner;
}
registerClass(outer, 'outer');
class Holder {
  scale = 2;
  
  /**
   * @param {Bag} param0 - The param0.
   * @returns {number} The result.
   */

  scaled = (rtiParam0, ...rtiOverloadRest) => {
    const rtiOverloadStore = [rtiParam0, ...rtiOverloadRest];
    return (({
      a
  }) => {

    if (!inspectType(rtiOverloadStore[0], "Bag", 'Holder#scaled', 'param0')) {
      youCanAddABreakpointHere();
    }
      return a * this.scale;
    }
    )(rtiParam0, ...rtiOverloadRest);
  };
}
registerClass(Holder, 'Holder');
registerTypedef('Holder', {
  "type": "object",
  "properties": {
    "scale": "number",
    "scaled": "Function"
  }
});
renamedArrow({
  a: 10
}); // ok

typedefArrow(); // ok

typedefArrow({
  a: 10
}); // ok

arrayArrow([1], 'one'); // ok

asyncArrow({
  a: 10
}); // ok

outer('text')({
  a: 10
}); // ok

new Holder().scaled({
  a: 10
}); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
renamedArrow({
  a: 'renamedArrow'
});
// @ts-expect-error

typedefArrow({
  a: 'typedefArrow'
});
// @ts-expect-error

arrayArrow(['arrayArrow'], 'one');
// @ts-expect-error

asyncArrow({
  a: 'asyncArrow'
});
// @ts-expect-error

outer('text')({
  a: 'inner'
});
// @ts-expect-error

new Holder().scaled({
  a: 'scaled'
});
