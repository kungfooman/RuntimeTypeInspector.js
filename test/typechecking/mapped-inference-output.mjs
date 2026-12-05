registerTypedef('Listener', {
  "type": "function",
  "parameters": [
    {
      "type": "parameter",
      "paramType": {
        "type": "intersection",
        "members": [
          {
            "type": "indexedAccess",
            "index": "K",
            "object": {
              "type": "intersection",
              "members": [
                {
                  "type": "reference",
                  "name": "Pick",
                  "args": [
                    "E",
                    {
                      "type": "intersection",
                      "members": [
                        "K",
                        {
                          "type": "keyof",
                          "argument": "E"
                        }
                      ]
                    }
                  ]
                },
                {
                  "type": "object",
                  "indexSignatures": [
                    {
                      "type": "indexSignature",
                      "indexType": {
                        "type": "object",
                        "properties": {
                          "kind": "string"
                        }
                      },
                      "indexParameters": [
                        {
                          "type": "parameter",
                          "paramType": "string",
                          "name": "type"
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          },
          {
            "type": "object",
            "properties": {
              "target": "T"
            }
          }
        ]
      },
      "name": "e"
    }
  ],
  "ret": "void"
}, ["K","E","T"], ["string",{"type":"object","properties":{}},null]);
registerTypedef('ListenerMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "M"
  },
  "element": "K",
  "result": {
    "type": "reference",
    "name": "Listener",
    "args": [
      {
        "type": "intersection",
        "members": [
          "K",
          "string"
        ]
      },
      "E",
      "T"
    ]
  }
}, ["M","E","T"], [null,{"type":"object","properties":{}},null]);
registerTypedef('WidgetEventMap', {
  "type": "object",
  "properties": {
    "layeradd": {
      "type": "object",
      "properties": {
        "layer": "string"
      }
    }
  }
});
registerTypedef('MyMap', {
  "type": "record",
  "key": "string",
  "val": "number"
});

/**
 * Inference through a mapped type alias falls back to the value's own keys: `takeMap` infers `M` from its argument through `ListenerMap<M, ...>`, whose `keyof M` iterable has nothing to iterate while `M` is still unpinned, so the checker used to fail closed with `validateMapping: missing tempTypeObject` on well-formed listener maps. The fallback materializes the mapping from the passed object's keys (own plus prototype members, so class methods are seen exactly like `keyof` sees them) and every value is still checked against its per-key listener, so well-formed maps pass and non-function listeners still warn. Identity results (`M[K]`) pass every key as `unknown` like tsc does, and identities over a record or object constraint resolve every key against the constraint (record members check against the value type, keys a literal constraint does not name pass as `unknown` like the inferred shape extending it). `as Exclude` drops are kept because tsc checks every source value and never excess-checks inferred targets, and results tsc cannot infer through (conditionals over the erased template, shadowed key variables) stay failing closed. Deliberate gaps with tsc verdicts: primitives carry no keys to infer from, so they warn while tsc collapses the map to `{}` and accepts every non-nullish value (`null` warns on both sides); template-literal `as` renames keep the key best-effort while tsc reverse-infers the source and excess-checks it; symbol keys are never collected; non-identity results over constraint bases stay failing closed while tsc infers through; fully literal constraints excess-fail extra keys while tsc infers through; function values only check `typeof` (so a mistyped handler body passes RTI while tsc rejects it, exactly like concrete maps already did); inference stays per-argument, so a second parameter cannot retroactively fail the first. Every throwing call carries `@ts-expect-error`, so a tsc-strict run is green if and only if each directive is consumed and nothing else errors; `*-errors.json` pins the same sequence for RTI.
 */

/**
 * @template {string} K
 * @template {object} E
 * @template [T=object]
 * @typedef {(e: (Pick<E, K & keyof E> & {[type: string]: {kind: string}})[K] & {target: T}) => void} Listener
 */

/**
 * @template M
 * @template {object} E
 * @template [T=object]
 * @typedef {{[K in keyof M]: Listener<K & string, E, T>}} ListenerMap
 */
/** @typedef {{layeradd: {layer: string}}} WidgetEventMap */

/**
 * @template M
 * @param {ListenerMap<M, WidgetEventMap, object>} m
 */
export function takeMap(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "reference",
    "name": "ListenerMap",
    "args": [
      "M",
      "WidgetEventMap",
      {
        "type": "object",
        "properties": {}
      }
    ],
    "optional": false
  }, 'takeMap', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeMap, 'takeMap');

/**
 * @param {ListenerMap<WidgetEventMap, WidgetEventMap, object>} m
 */

export function takeConcrete(m) {
  if (!inspectType(m, {
    "type": "reference",
    "name": "ListenerMap",
    "args": [
      "WidgetEventMap",
      "WidgetEventMap",
      {
        "type": "object",
        "properties": {}
      }
    ],
    "optional": false
  }, 'takeConcrete', 'm')) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeConcrete, 'takeConcrete');

/**
 * @template M
 * @param {{[K in keyof M]: M[K]}} m
 */

export function takeIdent(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "indexedAccess",
      "index": "K",
      "object": "M"
    },
    "optional": false
  }, 'takeIdent', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeIdent, 'takeIdent');

/**
 * @template M
 * @param {{[K in keyof M]: M[K] extends number ? number : string}} m
 */

export function takeCond(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "condition",
      "checkType": {
        "type": "indexedAccess",
        "index": "K",
        "object": "M"
      },
      "extendsType": "number",
      "trueType": "number",
      "falseType": "string"
    },
    "optional": false
  }, 'takeCond', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeCond, 'takeCond');

/**
 * @template M
 * @param {{[K in keyof M as Exclude<K, "drop">]: number}} m
 */

export function takeExclude(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": "number",
    "nameType": {
      "type": "reference",
      "name": "Exclude",
      "args": [
        "K",
        "\"drop\""
      ]
    },
    "optional": false
  }, 'takeExclude', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeExclude, 'takeExclude');

/**
 * @template M
 * @param {{[K in keyof M]: number}} m
 */

export function takeDirect(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": "number",
    "optional": false
  }, 'takeDirect', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeDirect, 'takeDirect');

/**
 * @template M
 * @param {{[M in keyof M]: number}} m
 */

export function takeShadow(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "M",
    "result": "number",
    "optional": false
  }, 'takeShadow', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeShadow, 'takeShadow');

/**
 * @template M
 * @param {{[K in keyof M]: M[K] | undefined}} m
 */

export function takeUnionRes(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "union",
      "members": [
        {
          "type": "indexedAccess",
          "index": "K",
          "object": "M"
        },
        "undefined"
      ]
    },
    "optional": false
  }, 'takeUnionRes', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeUnionRes, 'takeUnionRes');

/**
 * @template M
 * @param {{[K in keyof M]: {[J in keyof M[K]]: number}}} m
 */

export function takeNested(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "mapping",
      "iterable": {
        "type": "keyof",
        "argument": {
          "type": "indexedAccess",
          "index": "K",
          "object": "M"
        }
      },
      "element": "J",
      "result": "number"
    },
    "optional": false
  }, 'takeNested', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeNested, 'takeNested');

/**
 * @template M
 * @param {{[K in keyof M]: {[J in keyof M[K]]: M[K][J] extends number ? {n: number} : {s: string}}}} m
 */

export function takeNestedCond(m) {
  const rtiTemplates = {
    "M": "any"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "mapping",
      "iterable": {
        "type": "keyof",
        "argument": {
          "type": "indexedAccess",
          "index": "K",
          "object": "M"
        }
      },
      "element": "J",
      "result": {
        "type": "condition",
        "checkType": {
          "type": "indexedAccess",
          "index": "J",
          "object": {
            "type": "indexedAccess",
            "index": "K",
            "object": "M"
          }
        },
        "extendsType": "number",
        "trueType": {
          "type": "object",
          "properties": {
            "n": "number"
          }
        },
        "falseType": {
          "type": "object",
          "properties": {
            "s": "string"
          }
        }
      }
    },
    "optional": false
  }, 'takeNestedCond', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeNestedCond, 'takeNestedCond');

/**
 * @template {Record<string, number>} M
 * @param {{[K in keyof M]: M[K]}} m
 */

export function takeConstrained(m) {
  const rtiTemplates = {
    "M": {
      "type": "record",
      "key": "string",
      "val": "number"
    }
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "indexedAccess",
      "index": "K",
      "object": "M"
    },
    "optional": false
  }, 'takeConstrained', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeConstrained, 'takeConstrained');
/** @typedef {Record<string, number>} MyMap */


/**
 * @template {MyMap} M
 * @param {{[K in keyof M]: M[K]}} m
 */

/** @typedef {Record<string, number>} MyMap */

/**
 * @template {MyMap} M
 * @param {{[K in keyof M]: M[K]}} m
 */
export function takeTypedefConstrained(m) {
  const rtiTemplates = {
    "M": "MyMap"
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "indexedAccess",
      "index": "K",
      "object": "M"
    },
    "optional": false
  }, 'takeTypedefConstrained', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeTypedefConstrained, 'takeTypedefConstrained');

/**
 * @template {number[]} M
 * @param {{[K in keyof M]: M[K]}} m
 */

export function takeArrayConstrained(m) {
  const rtiTemplates = {
    "M": {
      "type": "array",
      "elementType": "number"
    }
  };
  if (!inspectTypeWithTemplates(m, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "M"
    },
    "element": "K",
    "result": {
      "type": "indexedAccess",
      "index": "K",
      "object": "M"
    },
    "optional": false
  }, 'takeArrayConstrained', 'm', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return m;
}
registerClass(takeArrayConstrained, 'takeArrayConstrained');
class Widget {
  constructor() {
    this.name = 'widget';
  }
  render() {
    return this.name;
  }
}
registerClass(Widget, 'Widget');
registerTypedef('Widget', {
  "type": "object",
  "properties": {
    "render": "Function",
    "name": "string"
  }
});
/** @param {{layer: string}} e */

function addLayer({
  layer
}) {
  if (!inspectType(arguments[0], {
    "type": "object",
    "properties": {
      "layer": "string"
    },
    "optional": false
  }, 'addLayer', 'e')) {
    youCanAddABreakpointHere();
  }
  console.log(layer);
}
registerClass(addLayer, 'addLayer');
takeMap({
  layeradd: addLayer
}); // ok: inferred M pins to the passed shape

takeConcrete({
  layeradd: addLayer
}); // ok: concrete M materializes directly

// @ts-expect-error: 42 is no listener function

 // ok: concrete M materializes directly

// @ts-expect-error: 42 is no listener function
takeMap({
  layeradd: 42
});
takeIdent({
  a: 1,
  b: 'x'
}); // ok: identity infers the source shape

// @ts-expect-error: conditionals block inference, nothing satisfies the target

 // ok: identity infers the source shape

// @ts-expect-error: conditionals block inference, nothing satisfies the target
takeCond({
  a: 1,
  b: 'x'
});
// @ts-expect-error: conditionals block inference, nothing satisfies the target

takeCond({
  a: true
});
takeExclude({
  keep: 1,
  drop: 2
}); // ok: every source value is a number

// @ts-expect-error: string is no number

 // ok: every source value is a number

// @ts-expect-error: string is no number
takeExclude({
  keep: 1,
  drop: 'x'
});
// @ts-expect-error: boolean is no number

takeExclude({
  other: true
});
// @ts-expect-error: render is no number

takeDirect(new Widget());
// @ts-expect-error: shadowed key variables resolve to nothing usable

takeShadow({
  a: 1
});
takeUnionRes({
  a: 'x'
}); // ok: the union always accepts the inferred member

takeNested({
  outer: {
    inner: 1
  }
}); // ok: every level infers from its source

// @ts-expect-error: string is no number

 // ok: every level infers from its source

// @ts-expect-error: string is no number
takeNested({
  outer: {
    inner: 'x'
  }
});
// @ts-expect-error: a primitive is no nested map

takeNested({
  outer: 5
});
// @ts-expect-error: nested conditionals block inference like top-level ones

takeNestedCond({
  a: {
    inner: 1
  }
});
takeConstrained({
  a: 1,
  b: 2
}); // ok: every member satisfies the constraint

// @ts-expect-error: string is no number

 // ok: every member satisfies the constraint

// @ts-expect-error: string is no number
takeConstrained({
  a: 'x'
});
// @ts-expect-error: null is no map

takeIdent(null);
// @ts-expect-error: null is neither a map nor undefined

takeUnionRes(null);
// @ts-expect-error: null extends no record constraint

takeConstrained(null);
takeTypedefConstrained({
  a: 1
}); // ok: the typedef resolves before checking

// @ts-expect-error: string is no number

 // ok: the typedef resolves before checking

// @ts-expect-error: string is no number
takeTypedefConstrained({
  a: 'x'
});
takeArrayConstrained([1, 2]); // ok: every index satisfies the element type

// @ts-expect-error: string is no number

 // ok: every index satisfies the element type

// @ts-expect-error: string is no number
takeArrayConstrained([1, 'x']);
console.log('ok');
