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
            "index": "EventName",
            "object": {
              "type": "intersection",
              "members": [
                {
                  "type": "reference",
                  "name": "Pick",
                  "args": [
                    "EventMap",
                    {
                      "type": "intersection",
                      "members": [
                        "EventName",
                        {
                          "type": "keyof",
                          "argument": "EventMap"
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
              "target": "EventTarget"
            }
          }
        ]
      },
      "name": "event"
    }
  ],
  "ret": "void"
}, ["EventName","EventMap","EventTarget"], ["string",{"type":"object","properties":{}},null]);
registerTypedef('ListenerMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": {
    "type": "reference",
    "name": "Listener",
    "args": [
      {
        "type": "intersection",
        "members": [
          "MapKey",
          "string"
        ]
      },
      "EventMap",
      "EventTarget"
    ]
  }
}, ["MapType","EventMap","EventTarget"], [null,{"type":"object","properties":{}},null]);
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
registerTypedef('IdentityMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": {
    "type": "indexedAccess",
    "index": "MapKey",
    "object": "MapType"
  }
}, ["MapType"]);
registerTypedef('ConditionalMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": {
    "type": "condition",
    "checkType": {
      "type": "indexedAccess",
      "index": "MapKey",
      "object": "MapType"
    },
    "extendsType": "number",
    "trueType": "number",
    "falseType": "string"
  }
}, ["MapType"]);
registerTypedef('ExcludeDropMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": "number",
  "nameType": {
    "type": "reference",
    "name": "Exclude",
    "args": [
      "MapKey",
      "\"drop\""
    ]
  }
}, ["MapType"]);
registerTypedef('DirectNumberMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": "number"
}, ["MapType"]);
registerTypedef('ShadowMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "ShadowedMap"
  },
  "element": "ShadowedMap",
  "result": "number"
}, ["ShadowedMap"]);
registerTypedef('UnionResultMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": {
    "type": "union",
    "members": [
      {
        "type": "indexedAccess",
        "index": "MapKey",
        "object": "MapType"
      },
      "undefined"
    ]
  }
}, ["MapType"]);
registerTypedef('NestedMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": {
        "type": "indexedAccess",
        "index": "MapKey",
        "object": "MapType"
      }
    },
    "element": "InnerKey",
    "result": "number"
  }
}, ["MapType"]);
registerTypedef('NestedConditionalMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "MapType"
  },
  "element": "MapKey",
  "result": {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": {
        "type": "indexedAccess",
        "index": "MapKey",
        "object": "MapType"
      }
    },
    "element": "InnerKey",
    "result": {
      "type": "condition",
      "checkType": {
        "type": "indexedAccess",
        "index": "InnerKey",
        "object": {
          "type": "indexedAccess",
          "index": "MapKey",
          "object": "MapType"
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
  }
}, ["MapType"]);
registerTypedef('ConstrainedIdentityMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "ConstrainedMap"
  },
  "element": "MapKey",
  "result": {
    "type": "indexedAccess",
    "index": "MapKey",
    "object": "ConstrainedMap"
  }
}, ["ConstrainedMap"], [{"type":"record","key":"string","val":"number"}]);
registerTypedef('MyMap', {
  "type": "record",
  "key": "string",
  "val": "number"
});
registerTypedef('TypedefConstrainedMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "TypedefMap"
  },
  "element": "MapKey",
  "result": {
    "type": "indexedAccess",
    "index": "MapKey",
    "object": "TypedefMap"
  }
}, ["TypedefMap"], ["MyMap"]);
registerTypedef('ArrayConstrainedMap', {
  "type": "mapping",
  "iterable": {
    "type": "keyof",
    "argument": "ArrayMap"
  },
  "element": "MapKey",
  "result": {
    "type": "indexedAccess",
    "index": "MapKey",
    "object": "ArrayMap"
  }
}, ["ArrayMap"], [{"type":"array","elementType":"number"}]);
registerTypedef('LayerEvent', {
  "type": "object",
  "properties": {
    "layer": "string"
  }
});
registerTypedef('EventTarget', {
  "type": "object",
  "properties": {
    "addEventListener": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "string",
          "name": "type"
        },
        {
          "type": "parameter",
          "paramType": {
            "type": "union",
            "members": [
              "EventListenerOrEventListenerObject",
              "null"
            ]
          },
          "name": "callback"
        },
        {
          "type": "parameter",
          "paramType": {
            "type": "union",
            "members": [
              "AddEventListenerOptions",
              "boolean"
            ]
          },
          "name": "options"
        }
      ],
      "ret": "void",
      "optional": false
    },
    "dispatchEvent": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "Event",
          "name": "event"
        }
      ],
      "ret": "boolean",
      "optional": false
    },
    "removeEventListener": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "string",
          "name": "type"
        },
        {
          "type": "parameter",
          "paramType": {
            "type": "union",
            "members": [
              "EventListenerOrEventListenerObject",
              "null"
            ]
          },
          "name": "callback"
        },
        {
          "type": "parameter",
          "paramType": {
            "type": "union",
            "members": [
              "EventListenerOptions",
              "boolean"
            ]
          },
          "name": "options"
        }
      ],
      "ret": "void",
      "optional": false
    }
  }
});

/**
 * Inference through a mapped type alias falls back to the value's own keys: `takeMap` infers `MapType` from its argument through `ListenerMap<MapType, ...>`, whose `keyof MapType` iterable has nothing to iterate while `MapType` is still unpinned, so the checker used to fail closed with `validateMapping: missing tempTypeObject` on well-formed listener maps. The fallback materializes the mapping from the passed object's keys (own plus prototype members, so class methods are seen exactly like `keyof` sees them) and every value is still checked against its per-key listener, so well-formed maps pass and non-function listeners still warn. Identity results (`MapType[MapKey]`) pass every key as `unknown` like tsc does, and identities over a record or object constraint resolve every key against the constraint (record members check against the value type, keys a literal constraint does not name pass as `unknown` like the inferred shape extending it). `as Exclude` drops are kept because tsc checks every source value and never excess-checks inferred targets, and results tsc cannot infer through (conditionals over the erased template, shadowed key variables) stay failing closed. Deliberate gaps with tsc verdicts: primitives carry no keys to infer from, so they warn while tsc collapses the map to `{}` and accepts every non-nullish value (`null` warns on both sides); template-literal `as` renames keep the key best-effort while tsc reverse-infers the source and excess-checks it; symbol keys are never collected; non-identity results over constraint bases stay failing closed while tsc infers through; fully literal constraints excess-fail extra keys while tsc infers through; function values only check `typeof` (so a mistyped handler body passes RTI while tsc rejects it, exactly like concrete maps already did); inference stays per-argument, so a second parameter cannot retroactively fail the first. Every throwing call carries `@ts-expect-error`, so a tsc-strict run is green if and only if each directive is consumed and nothing else errors; `*-errors.json` pins the same sequence for RTI.
 */

/**
 * @template {string} EventName - The name of the subscribed event, one key of the event map
 * @template {object} EventMap - The map from event names to event payloads
 * @template [EventTarget=object] - The target the listener receives alongside the event
 * @typedef {(
 *   event: (Pick<EventMap, EventName & keyof EventMap> & {
 *     [type: string]: {
 *       kind: string
 *     }
 *   })[EventName] & {
 *     target: EventTarget
 *   }
 * ) => void} Listener
 */

/**
 * @template MapType - The source shape the mapping iterates over
 * @template {object} EventMap - The map from event names to event payloads
 * @template [EventTarget=object] - The target the listener receives alongside the event
 * @typedef {{
 *   [MapKey in keyof MapType]: Listener<MapKey & string, EventMap, EventTarget>
 * }} ListenerMap
 */

/**
 * @typedef {{
 *   layeradd: {
 *     layer: string
 *   }
 * }} WidgetEventMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ListenerMap<MapType, WidgetEventMap, object>} value - The map to check
 */
export function takeMap(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "ListenerMap",
    "args": [
      "MapType",
      "WidgetEventMap",
      {
        "type": "object",
        "properties": {}
      }
    ],
    "optional": false
  }, 'takeMap', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeMap, 'takeMap');

/**
 * @param {ListenerMap<WidgetEventMap, WidgetEventMap, object>} value - The map to check
 */

export function takeConcrete(value) {
  if (!inspectType(value, {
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
  }, 'takeConcrete', 'value')) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeConcrete, 'takeConcrete');

/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey]
 * }} IdentityMap
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @param {IdentityMap<MapType>} value - The map to check
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey]
 * }} IdentityMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {IdentityMap<MapType>} value - The map to check
 */
export function takeIdent(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "IdentityMap",
    "args": [
      "MapType"
    ],
    "optional": false
  }, 'takeIdent', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeIdent, 'takeIdent');

/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey] extends number ? number : string
 * }} ConditionalMap
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ConditionalMap<MapType>} value - The map to check
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey] extends number ? number : string
 * }} ConditionalMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ConditionalMap<MapType>} value - The map to check
 */
export function takeCond(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "ConditionalMap",
    "args": [
      "MapType"
    ],
    "optional": false
  }, 'takeCond', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeCond, 'takeCond');

/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType as Exclude<MapKey, "drop">]: number
 * }} ExcludeDropMap
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ExcludeDropMap<MapType>} value - The map to check
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType as Exclude<MapKey, "drop">]: number
 * }} ExcludeDropMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ExcludeDropMap<MapType>} value - The map to check
 */
export function takeExclude(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "ExcludeDropMap",
    "args": [
      "MapType"
    ],
    "optional": false
  }, 'takeExclude', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeExclude, 'takeExclude');

/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: number
 * }} DirectNumberMap
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @param {DirectNumberMap<MapType>} value - The map to check
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: number
 * }} DirectNumberMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {DirectNumberMap<MapType>} value - The map to check
 */
export function takeDirect(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "DirectNumberMap",
    "args": [
      "MapType"
    ],
    "optional": false
  }, 'takeDirect', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeDirect, 'takeDirect');

/**
 * @template ShadowedMap - The source shape whose key scope is shadowed
 * @typedef {{
 *   [ShadowedMap in keyof ShadowedMap]: number
 * }} ShadowMap
 */


/**
 * @template ShadowedMap - The source shape whose key scope is shadowed
 * @param {ShadowMap<ShadowedMap>} value - The map to check
 */


/**
 * @template ShadowedMap - The source shape whose key scope is shadowed
 * @typedef {{
 *   [ShadowedMap in keyof ShadowedMap]: number
 * }} ShadowMap
 */

/**
 * @template ShadowedMap - The source shape whose key scope is shadowed
 * @param {ShadowMap<ShadowedMap>} value - The map to check
 */
export function takeShadow(value) {
  const rtiTemplates = {
    "ShadowedMap": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "ShadowMap",
    "args": [
      "ShadowedMap"
    ],
    "optional": false
  }, 'takeShadow', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeShadow, 'takeShadow');

/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey] | undefined
 * }} UnionResultMap
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @param {UnionResultMap<MapType>} value - The map to check
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey] | undefined
 * }} UnionResultMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {UnionResultMap<MapType>} value - The map to check
 */
export function takeUnionRes(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "UnionResultMap",
    "args": [
      "MapType"
    ],
    "optional": false
  }, 'takeUnionRes', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeUnionRes, 'takeUnionRes');

/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: {
 *     [InnerKey in keyof MapType[MapKey]]: number
 *   }
 * }} NestedMap
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @param {NestedMap<MapType>} value - The map to check
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: {
 *     [InnerKey in keyof MapType[MapKey]]: number
 *   }
 * }} NestedMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {NestedMap<MapType>} value - The map to check
 */
export function takeNested(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "NestedMap",
    "args": [
      "MapType"
    ],
    "optional": false
  }, 'takeNested', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeNested, 'takeNested');

/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: {
 *     [InnerKey in keyof MapType[MapKey]]: MapType[MapKey][InnerKey] extends number ? {
 *       n: number
 *     } : {
 *       s: string
 *     }
 *   }
 * }} NestedConditionalMap
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @param {NestedConditionalMap<MapType>} value - The map to check
 */


/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: {
 *     [InnerKey in keyof MapType[MapKey]]: MapType[MapKey][InnerKey] extends number ? {
 *       n: number
 *     } : {
 *       s: string
 *     }
 *   }
 * }} NestedConditionalMap
 */

/**
 * @template MapType - The source shape inferred from the passed map
 * @param {NestedConditionalMap<MapType>} value - The map to check
 */
export function takeNestedCond(value) {
  const rtiTemplates = {
    "MapType": "any"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "NestedConditionalMap",
    "args": [
      "MapType"
    ],
    "optional": false
  }, 'takeNestedCond', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeNestedCond, 'takeNestedCond');

/**
 * @template {Record<string, number>} ConstrainedMap - The constraint the inferred shape must extend
 * @typedef {{
 *   [MapKey in keyof ConstrainedMap]: ConstrainedMap[MapKey]
 * }} ConstrainedIdentityMap
 */


/**
 * @template {Record<string, number>} ConstrainedMap - The constraint the inferred shape must extend
 * @param {ConstrainedIdentityMap<ConstrainedMap>} value - The map to check
 */


/**
 * @template {Record<string, number>} ConstrainedMap - The constraint the inferred shape must extend
 * @typedef {{
 *   [MapKey in keyof ConstrainedMap]: ConstrainedMap[MapKey]
 * }} ConstrainedIdentityMap
 */

/**
 * @template {Record<string, number>} ConstrainedMap - The constraint the inferred shape must extend
 * @param {ConstrainedIdentityMap<ConstrainedMap>} value - The map to check
 */
export function takeConstrained(value) {
  const rtiTemplates = {
    "ConstrainedMap": {
      "type": "record",
      "key": "string",
      "val": "number"
    }
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "ConstrainedIdentityMap",
    "args": [
      "ConstrainedMap"
    ],
    "optional": false
  }, 'takeConstrained', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeConstrained, 'takeConstrained');
/** @typedef {Record<string, number>} MyMap */


/**
 * @template {MyMap} TypedefMap - The typedef constraint the inferred shape must extend
 * @typedef {{
 *   [MapKey in keyof TypedefMap]: TypedefMap[MapKey]
 * }} TypedefConstrainedMap
 */


/**
 * @template {MyMap} TypedefMap - The typedef constraint the inferred shape must extend
 * @param {TypedefConstrainedMap<TypedefMap>} value - The map to check
 */

/** @typedef {Record<string, number>} MyMap */

/**
 * @template {MyMap} TypedefMap - The typedef constraint the inferred shape must extend
 * @typedef {{
 *   [MapKey in keyof TypedefMap]: TypedefMap[MapKey]
 * }} TypedefConstrainedMap
 */

/**
 * @template {MyMap} TypedefMap - The typedef constraint the inferred shape must extend
 * @param {TypedefConstrainedMap<TypedefMap>} value - The map to check
 */
export function takeTypedefConstrained(value) {
  const rtiTemplates = {
    "TypedefMap": "MyMap"
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "TypedefConstrainedMap",
    "args": [
      "TypedefMap"
    ],
    "optional": false
  }, 'takeTypedefConstrained', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeTypedefConstrained, 'takeTypedefConstrained');

/**
 * @template {number[]} ArrayMap - The array constraint the inferred tuple must extend
 * @typedef {{
 *   [MapKey in keyof ArrayMap]: ArrayMap[MapKey]
 * }} ArrayConstrainedMap
 */


/**
 * @template {number[]} ArrayMap - The array constraint the inferred tuple must extend
 * @param {ArrayConstrainedMap<ArrayMap>} value - The map to check
 */


/**
 * @template {number[]} ArrayMap - The array constraint the inferred tuple must extend
 * @typedef {{
 *   [MapKey in keyof ArrayMap]: ArrayMap[MapKey]
 * }} ArrayConstrainedMap
 */

/**
 * @template {number[]} ArrayMap - The array constraint the inferred tuple must extend
 * @param {ArrayConstrainedMap<ArrayMap>} value - The map to check
 */
export function takeArrayConstrained(value) {
  const rtiTemplates = {
    "ArrayMap": {
      "type": "array",
      "elementType": "number"
    }
  };
  if (!inspectTypeWithTemplates(value, {
    "type": "reference",
    "name": "ArrayConstrainedMap",
    "args": [
      "ArrayMap"
    ],
    "optional": false
  }, 'takeArrayConstrained', 'value', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return value;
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

/**
 * @typedef {{
 *   layer: string
 * }} LayerEvent
 */

/** @param {LayerEvent} event - The added layer */


/**
 * @typedef {{
 *   layer: string
 * }} LayerEvent
 */
/** @param {LayerEvent} event - The added layer */
function addLayer({
  layer
}) {
  if (!inspectType(arguments[0], "LayerEvent", 'addLayer', 'event')) {
    youCanAddABreakpointHere();
  }
  console.log(layer);
}
registerClass(addLayer, 'addLayer');
takeMap({
  layeradd: addLayer
}); // ok: inferred MapType pins to the passed shape

takeConcrete({
  layeradd: addLayer
}); // ok: concrete MapType materializes directly

// @ts-expect-error: 42 is no listener function

 // ok: concrete MapType materializes directly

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

