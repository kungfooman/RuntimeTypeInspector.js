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

/**
 * Inference through a mapped type alias falls back to the value's own keys: `takeMap` infers `M` from its argument through `ListenerMap<M, ...>`, whose `keyof M` iterable has nothing to iterate while `M` is still unpinned, so the checker used to fail closed with `validateMapping: missing tempTypeObject` on well-formed listener maps. The fallback materializes the mapping from the passed object's keys instead, and every value is still checked against its per-key listener, so well-formed maps pass and non-function listeners still warn. Every throwing call carries `@ts-expect-error`, so a tsc-strict run is green if and only if each directive is consumed and nothing else errors; `*-errors.json` pins the same sequence for RTI.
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
console.log('ok');
