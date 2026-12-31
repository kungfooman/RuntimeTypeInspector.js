registerTypedef('ClickableEventName', {
  "type": "keyof",
  "argument": "HTMLElementEventMap"
});
registerTypedef('Node', {
  "type": "intersection",
  "members": [
    "EventTarget",
    {
      "type": "object",
      "properties": {
        "baseURI": {
          "type": "atom",
          "atomType": "string",
          "readonly": true
        },
        "childNodes": {
          "type": "reference",
          "name": "NodeListOf",
          "args": [
            "ChildNode"
          ],
          "readonly": true
        },
        "firstChild": {
          "type": "union",
          "members": [
            "ChildNode",
            "null"
          ],
          "readonly": true
        },
        "isConnected": {
          "type": "atom",
          "atomType": "boolean",
          "readonly": true
        },
        "lastChild": {
          "type": "union",
          "members": [
            "ChildNode",
            "null"
          ],
          "readonly": true
        },
        "nextSibling": {
          "type": "union",
          "members": [
            "ChildNode",
            "null"
          ],
          "readonly": true
        },
        "nodeName": {
          "type": "atom",
          "atomType": "string",
          "readonly": true
        },
        "nodeType": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "nodeValue": {
          "type": "union",
          "members": [
            "string",
            "null"
          ]
        },
        "ownerDocument": {
          "type": "union",
          "members": [
            "Document",
            "null"
          ],
          "readonly": true
        },
        "parentElement": {
          "type": "union",
          "members": [
            "HTMLElement",
            "null"
          ],
          "readonly": true
        },
        "parentNode": {
          "type": "union",
          "members": [
            "ParentNode",
            "null"
          ],
          "readonly": true
        },
        "previousSibling": {
          "type": "union",
          "members": [
            "ChildNode",
            "null"
          ],
          "readonly": true
        },
        "textContent": {
          "type": "union",
          "members": [
            "string",
            "null"
          ]
        },
        "appendChild": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "T",
              "name": "node"
            }
          ],
          "ret": "T"
        },
        "cloneNode": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "boolean",
              "name": "subtree"
            }
          ],
          "ret": "Node"
        },
        "compareDocumentPosition": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "Node",
              "name": "other"
            }
          ],
          "ret": "number"
        },
        "contains": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "Node",
                  "null"
                ]
              },
              "name": "other"
            }
          ],
          "ret": "boolean"
        },
        "getRootNode": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GetRootNodeOptions",
              "name": "options"
            }
          ],
          "ret": "Node"
        },
        "hasChildNodes": {
          "type": "function",
          "parameters": [],
          "ret": "boolean"
        },
        "insertBefore": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "T",
              "name": "node"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "Node",
                  "null"
                ]
              },
              "name": "child"
            }
          ],
          "ret": "T"
        },
        "isDefaultNamespace": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "string",
                  "null"
                ]
              },
              "name": "namespace"
            }
          ],
          "ret": "boolean"
        },
        "isEqualNode": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "Node",
                  "null"
                ]
              },
              "name": "otherNode"
            }
          ],
          "ret": "boolean"
        },
        "isSameNode": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "Node",
                  "null"
                ]
              },
              "name": "otherNode"
            }
          ],
          "ret": "boolean"
        },
        "lookupNamespaceURI": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "string",
                  "null"
                ]
              },
              "name": "prefix"
            }
          ],
          "ret": {
            "type": "union",
            "members": [
              "string",
              "null"
            ]
          }
        },
        "lookupPrefix": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "string",
                  "null"
                ]
              },
              "name": "namespace"
            }
          ],
          "ret": {
            "type": "union",
            "members": [
              "string",
              "null"
            ]
          }
        },
        "normalize": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "removeChild": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "T",
              "name": "child"
            }
          ],
          "ret": "T"
        },
        "replaceChild": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "Node",
              "name": "node"
            },
            {
              "type": "parameter",
              "paramType": "T",
              "name": "child"
            }
          ],
          "ret": "T"
        },
        "ELEMENT_NODE": {
          "type": "atom",
          "atomType": 1,
          "readonly": true
        },
        "ATTRIBUTE_NODE": {
          "type": "atom",
          "atomType": 2,
          "readonly": true
        },
        "TEXT_NODE": {
          "type": "atom",
          "atomType": 3,
          "readonly": true
        },
        "CDATA_SECTION_NODE": {
          "type": "atom",
          "atomType": 4,
          "readonly": true
        },
        "ENTITY_REFERENCE_NODE": {
          "type": "atom",
          "atomType": 5,
          "readonly": true
        },
        "ENTITY_NODE": {
          "type": "atom",
          "atomType": 6,
          "readonly": true
        },
        "PROCESSING_INSTRUCTION_NODE": {
          "type": "atom",
          "atomType": 7,
          "readonly": true
        },
        "COMMENT_NODE": {
          "type": "atom",
          "atomType": 8,
          "readonly": true
        },
        "DOCUMENT_NODE": {
          "type": "atom",
          "atomType": 9,
          "readonly": true
        },
        "DOCUMENT_TYPE_NODE": {
          "type": "atom",
          "atomType": 10,
          "readonly": true
        },
        "DOCUMENT_FRAGMENT_NODE": {
          "type": "atom",
          "atomType": 11,
          "readonly": true
        },
        "NOTATION_NODE": {
          "type": "atom",
          "atomType": 12,
          "readonly": true
        },
        "DOCUMENT_POSITION_DISCONNECTED": {
          "type": "atom",
          "atomType": 1,
          "readonly": true
        },
        "DOCUMENT_POSITION_PRECEDING": {
          "type": "atom",
          "atomType": 2,
          "readonly": true
        },
        "DOCUMENT_POSITION_FOLLOWING": {
          "type": "atom",
          "atomType": 4,
          "readonly": true
        },
        "DOCUMENT_POSITION_CONTAINS": {
          "type": "atom",
          "atomType": 8,
          "readonly": true
        },
        "DOCUMENT_POSITION_CONTAINED_BY": {
          "type": "atom",
          "atomType": 16,
          "readonly": true
        },
        "DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC": {
          "type": "atom",
          "atomType": 32,
          "readonly": true
        }
      }
    }
  ]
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
registerTypedef('NodeListOf', {
  "type": "intersection",
  "members": [
    "NodeList",
    {
      "type": "object",
      "properties": {
        "item": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "index"
            }
          ],
          "ret": "TNode"
        },
        "forEach": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "function",
                "parameters": [
                  {
                    "type": "parameter",
                    "paramType": "TNode",
                    "name": "value"
                  },
                  {
                    "type": "parameter",
                    "paramType": "number",
                    "name": "key"
                  },
                  {
                    "type": "parameter",
                    "paramType": {
                      "type": "reference",
                      "name": "NodeListOf",
                      "args": [
                        "TNode"
                      ]
                    },
                    "name": "parent"
                  }
                ],
                "ret": "void"
              },
              "name": "callbackfn"
            },
            {
              "type": "parameter",
              "paramType": "any",
              "name": "thisArg"
            }
          ],
          "ret": "void"
        }
      },
      "indexSignatures": [
        {
          "type": "indexSignature",
          "indexType": "TNode",
          "indexParameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "index"
            }
          ]
        }
      ]
    }
  ]
}, ["TNode"], ["Node"]);
registerTypedef('NodeList', {
  "type": "object",
  "properties": {
    "length": {
      "type": "atom",
      "atomType": "number",
      "readonly": true
    },
    "item": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "number",
          "name": "index"
        }
      ],
      "ret": {
        "type": "union",
        "members": [
          "Node",
          "null"
        ]
      }
    },
    "forEach": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": {
            "type": "function",
            "parameters": [
              {
                "type": "parameter",
                "paramType": "Node",
                "name": "value"
              },
              {
                "type": "parameter",
                "paramType": "number",
                "name": "key"
              },
              {
                "type": "parameter",
                "paramType": "NodeList",
                "name": "parent"
              }
            ],
            "ret": "void"
          },
          "name": "callbackfn"
        },
        {
          "type": "parameter",
          "paramType": "any",
          "name": "thisArg"
        }
      ],
      "ret": "void"
    }
  },
  "indexSignatures": [
    {
      "type": "indexSignature",
      "indexType": "Node",
      "indexParameters": [
        {
          "type": "parameter",
          "paramType": "number",
          "name": "index"
        }
      ]
    }
  ]
});
registerTypedef('ReadableStreamReadDoneResult', {
  "type": "object",
  "properties": {
    "done": true,
    "value": {
      "type": "union",
      "members": [
        "T",
        "undefined"
      ],
      "optional": false
    }
  }
}, ["T"]);
registerTypedef('WindowEventMap', {
  "type": "intersection",
  "members": [
    "GlobalEventHandlersEventMap",
    "WindowEventHandlersEventMap",
    {
      "type": "object",
      "properties": {
        "DOMContentLoaded": "Event",
        "devicemotion": "DeviceMotionEvent",
        "deviceorientation": "DeviceOrientationEvent",
        "deviceorientationabsolute": "DeviceOrientationEvent",
        "gamepadconnected": "GamepadEvent",
        "gamepaddisconnected": "GamepadEvent",
        "orientationchange": "Event"
      }
    }
  ]
});
registerTypedef('WindowEventHandlersEventMap', {
  "type": "object",
  "properties": {
    "afterprint": "Event",
    "beforeprint": "Event",
    "beforeunload": "BeforeUnloadEvent",
    "gamepadconnected": "GamepadEvent",
    "gamepaddisconnected": "GamepadEvent",
    "hashchange": "HashChangeEvent",
    "languagechange": "Event",
    "message": "MessageEvent",
    "messageerror": "MessageEvent",
    "offline": "Event",
    "online": "Event",
    "pagehide": "PageTransitionEvent",
    "pagereveal": "PageRevealEvent",
    "pageshow": "PageTransitionEvent",
    "pageswap": "PageSwapEvent",
    "popstate": "PopStateEvent",
    "rejectionhandled": "PromiseRejectionEvent",
    "storage": "StorageEvent",
    "unhandledrejection": "PromiseRejectionEvent",
    "unload": "Event"
  }
});
registerTypedef('GlobalEventHandlersEventMap', {
  "type": "object",
  "properties": {
    "abort": "UIEvent",
    "animationcancel": "AnimationEvent",
    "animationend": "AnimationEvent",
    "animationiteration": "AnimationEvent",
    "animationstart": "AnimationEvent",
    "auxclick": "PointerEvent",
    "beforeinput": "InputEvent",
    "beforematch": "Event",
    "beforetoggle": "ToggleEvent",
    "blur": "FocusEvent",
    "cancel": "Event",
    "canplay": "Event",
    "canplaythrough": "Event",
    "change": "Event",
    "click": "PointerEvent",
    "close": "Event",
    "compositionend": "CompositionEvent",
    "compositionstart": "CompositionEvent",
    "compositionupdate": "CompositionEvent",
    "contextlost": "Event",
    "contextmenu": "PointerEvent",
    "contextrestored": "Event",
    "copy": "ClipboardEvent",
    "cuechange": "Event",
    "cut": "ClipboardEvent",
    "dblclick": "MouseEvent",
    "drag": "DragEvent",
    "dragend": "DragEvent",
    "dragenter": "DragEvent",
    "dragleave": "DragEvent",
    "dragover": "DragEvent",
    "dragstart": "DragEvent",
    "drop": "DragEvent",
    "durationchange": "Event",
    "emptied": "Event",
    "ended": "Event",
    "error": "ErrorEvent",
    "focus": "FocusEvent",
    "focusin": "FocusEvent",
    "focusout": "FocusEvent",
    "formdata": "FormDataEvent",
    "gotpointercapture": "PointerEvent",
    "input": "Event",
    "invalid": "Event",
    "keydown": "KeyboardEvent",
    "keypress": "KeyboardEvent",
    "keyup": "KeyboardEvent",
    "load": "Event",
    "loadeddata": "Event",
    "loadedmetadata": "Event",
    "loadstart": "Event",
    "lostpointercapture": "PointerEvent",
    "mousedown": "MouseEvent",
    "mouseenter": "MouseEvent",
    "mouseleave": "MouseEvent",
    "mousemove": "MouseEvent",
    "mouseout": "MouseEvent",
    "mouseover": "MouseEvent",
    "mouseup": "MouseEvent",
    "paste": "ClipboardEvent",
    "pause": "Event",
    "play": "Event",
    "playing": "Event",
    "pointercancel": "PointerEvent",
    "pointerdown": "PointerEvent",
    "pointerenter": "PointerEvent",
    "pointerleave": "PointerEvent",
    "pointermove": "PointerEvent",
    "pointerout": "PointerEvent",
    "pointerover": "PointerEvent",
    "pointerrawupdate": "Event",
    "pointerup": "PointerEvent",
    "progress": "ProgressEvent",
    "ratechange": "Event",
    "reset": "Event",
    "resize": "UIEvent",
    "scroll": "Event",
    "scrollend": "Event",
    "securitypolicyviolation": "SecurityPolicyViolationEvent",
    "seeked": "Event",
    "seeking": "Event",
    "select": "Event",
    "selectionchange": "Event",
    "selectstart": "Event",
    "slotchange": "Event",
    "stalled": "Event",
    "submit": "SubmitEvent",
    "suspend": "Event",
    "timeupdate": "Event",
    "toggle": "ToggleEvent",
    "touchcancel": "TouchEvent",
    "touchend": "TouchEvent",
    "touchmove": "TouchEvent",
    "touchstart": "TouchEvent",
    "transitioncancel": "TransitionEvent",
    "transitionend": "TransitionEvent",
    "transitionrun": "TransitionEvent",
    "transitionstart": "TransitionEvent",
    "volumechange": "Event",
    "waiting": "Event",
    "webkitanimationend": "Event",
    "webkitanimationiteration": "Event",
    "webkitanimationstart": "Event",
    "webkittransitionend": "Event",
    "wheel": "WheelEvent"
  }
});
registerTypedef('Window', {
  "type": "intersection",
  "members": [
    "EventTarget",
    "AnimationFrameProvider",
    "GlobalEventHandlers",
    "WindowEventHandlers",
    "WindowLocalStorage",
    "WindowOrWorkerGlobalScope",
    "WindowSessionStorage",
    {
      "type": "object",
      "properties": {
        "clientInformation": {
          "type": "atom",
          "atomType": "Navigator",
          "readonly": true
        },
        "closed": {
          "type": "atom",
          "atomType": "boolean",
          "readonly": true
        },
        "cookieStore": {
          "type": "atom",
          "atomType": "CookieStore",
          "readonly": true
        },
        "customElements": {
          "type": "atom",
          "atomType": "CustomElementRegistry",
          "readonly": true
        },
        "devicePixelRatio": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "document": {
          "type": "atom",
          "atomType": "Document",
          "readonly": true
        },
        "event": {
          "type": "union",
          "members": [
            "Event",
            "undefined"
          ],
          "readonly": true
        },
        "external": {
          "type": "atom",
          "atomType": "External",
          "readonly": true
        },
        "frameElement": {
          "type": "union",
          "members": [
            "Element",
            "null"
          ],
          "readonly": true
        },
        "frames": {
          "type": "atom",
          "atomType": "WindowProxy",
          "readonly": true
        },
        "history": {
          "type": "atom",
          "atomType": "History",
          "readonly": true
        },
        "innerHeight": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "innerWidth": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "length": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "location": "Location",
        "locationbar": {
          "type": "atom",
          "atomType": "BarProp",
          "readonly": true
        },
        "menubar": {
          "type": "atom",
          "atomType": "BarProp",
          "readonly": true
        },
        "name": "string",
        "navigator": {
          "type": "atom",
          "atomType": "Navigator",
          "readonly": true
        },
        "ondevicemotion": {
          "type": "union",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "Window",
                  "name": "this"
                },
                {
                  "type": "parameter",
                  "paramType": "DeviceMotionEvent",
                  "name": "ev"
                }
              ],
              "ret": "any"
            },
            "null"
          ]
        },
        "ondeviceorientation": {
          "type": "union",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "Window",
                  "name": "this"
                },
                {
                  "type": "parameter",
                  "paramType": "DeviceOrientationEvent",
                  "name": "ev"
                }
              ],
              "ret": "any"
            },
            "null"
          ]
        },
        "ondeviceorientationabsolute": {
          "type": "union",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "Window",
                  "name": "this"
                },
                {
                  "type": "parameter",
                  "paramType": "DeviceOrientationEvent",
                  "name": "ev"
                }
              ],
              "ret": "any"
            },
            "null"
          ]
        },
        "onorientationchange": {
          "type": "union",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "Window",
                  "name": "this"
                },
                {
                  "type": "parameter",
                  "paramType": "Event",
                  "name": "ev"
                }
              ],
              "ret": "any"
            },
            "null"
          ]
        },
        "opener": "any",
        "orientation": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "originAgentCluster": {
          "type": "atom",
          "atomType": "boolean",
          "readonly": true
        },
        "outerHeight": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "outerWidth": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "pageXOffset": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "pageYOffset": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "parent": {
          "type": "atom",
          "atomType": "WindowProxy",
          "readonly": true
        },
        "personalbar": {
          "type": "atom",
          "atomType": "BarProp",
          "readonly": true
        },
        "screen": {
          "type": "atom",
          "atomType": "Screen",
          "readonly": true
        },
        "screenLeft": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "screenTop": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "screenX": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "screenY": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "scrollX": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "scrollY": {
          "type": "atom",
          "atomType": "number",
          "readonly": true
        },
        "scrollbars": {
          "type": "atom",
          "atomType": "BarProp",
          "readonly": true
        },
        "self": {
          "type": "intersection",
          "members": [
            "Window",
            {
              "type": "typeof",
              "argument": "globalThis"
            }
          ],
          "readonly": true
        },
        "speechSynthesis": {
          "type": "atom",
          "atomType": "SpeechSynthesis",
          "readonly": true
        },
        "status": "string",
        "statusbar": {
          "type": "atom",
          "atomType": "BarProp",
          "readonly": true
        },
        "toolbar": {
          "type": "atom",
          "atomType": "BarProp",
          "readonly": true
        },
        "top": {
          "type": "union",
          "members": [
            "WindowProxy",
            "null"
          ],
          "readonly": true
        },
        "visualViewport": {
          "type": "union",
          "members": [
            "VisualViewport",
            "null"
          ],
          "readonly": true
        },
        "window": {
          "type": "intersection",
          "members": [
            "Window",
            {
              "type": "typeof",
              "argument": "globalThis"
            }
          ],
          "readonly": true
        },
        "alert": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "any",
              "name": "message"
            }
          ],
          "ret": "void"
        },
        "blur": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "cancelIdleCallback": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "handle"
            }
          ],
          "ret": "void"
        },
        "captureEvents": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "close": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "confirm": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "string",
              "name": "message"
            }
          ],
          "ret": "boolean"
        },
        "focus": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "getComputedStyle": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "Element",
              "name": "elt"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "string",
                  "null"
                ]
              },
              "name": "pseudoElt"
            }
          ],
          "ret": "CSSStyleDeclaration"
        },
        "getSelection": {
          "type": "function",
          "parameters": [],
          "ret": {
            "type": "union",
            "members": [
              "Selection",
              "null"
            ]
          }
        },
        "matchMedia": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "string",
              "name": "query"
            }
          ],
          "ret": "MediaQueryList"
        },
        "moveBy": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "x"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "y"
            }
          ],
          "ret": "void"
        },
        "moveTo": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "x"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "y"
            }
          ],
          "ret": "void"
        },
        "open": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "string",
                  "URL"
                ]
              },
              "name": "url"
            },
            {
              "type": "parameter",
              "paramType": "string",
              "name": "target"
            },
            {
              "type": "parameter",
              "paramType": "string",
              "name": "features"
            }
          ],
          "ret": {
            "type": "union",
            "members": [
              "WindowProxy",
              "null"
            ]
          }
        },
        "postMessage": {
          "type": "intersection",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "any",
                  "name": "message"
                },
                {
                  "type": "parameter",
                  "paramType": "string",
                  "name": "targetOrigin"
                },
                {
                  "type": "parameter",
                  "paramType": {
                    "type": "array",
                    "elementType": "Transferable"
                  },
                  "name": "transfer"
                }
              ],
              "ret": "void"
            },
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "any",
                  "name": "message"
                },
                {
                  "type": "parameter",
                  "paramType": "WindowPostMessageOptions",
                  "name": "options"
                }
              ],
              "ret": "void"
            }
          ]
        },
        "print": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "prompt": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "string",
              "name": "message"
            },
            {
              "type": "parameter",
              "paramType": "string",
              "name": "_default"
            }
          ],
          "ret": {
            "type": "union",
            "members": [
              "string",
              "null"
            ]
          }
        },
        "releaseEvents": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "requestIdleCallback": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "IdleRequestCallback",
              "name": "callback"
            },
            {
              "type": "parameter",
              "paramType": "IdleRequestOptions",
              "name": "options"
            }
          ],
          "ret": "number"
        },
        "resizeBy": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "x"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "y"
            }
          ],
          "ret": "void"
        },
        "resizeTo": {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "width"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "height"
            }
          ],
          "ret": "void"
        },
        "scroll": {
          "type": "intersection",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "ScrollToOptions",
                  "name": "options"
                }
              ],
              "ret": "void"
            },
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "number",
                  "name": "x"
                },
                {
                  "type": "parameter",
                  "paramType": "number",
                  "name": "y"
                }
              ],
              "ret": "void"
            }
          ]
        },
        "scrollBy": {
          "type": "intersection",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "ScrollToOptions",
                  "name": "options"
                }
              ],
              "ret": "void"
            },
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "number",
                  "name": "x"
                },
                {
                  "type": "parameter",
                  "paramType": "number",
                  "name": "y"
                }
              ],
              "ret": "void"
            }
          ]
        },
        "scrollTo": {
          "type": "intersection",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "ScrollToOptions",
                  "name": "options"
                }
              ],
              "ret": "void"
            },
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "number",
                  "name": "x"
                },
                {
                  "type": "parameter",
                  "paramType": "number",
                  "name": "y"
                }
              ],
              "ret": "void"
            }
          ]
        },
        "stop": {
          "type": "function",
          "parameters": [],
          "ret": "void"
        },
        "addEventListener": {
          "type": "intersection",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "K",
                  "name": "type"
                },
                {
                  "type": "parameter",
                  "paramType": {
                    "type": "function",
                    "parameters": [
                      {
                        "type": "parameter",
                        "paramType": "Window",
                        "name": "this"
                      },
                      {
                        "type": "parameter",
                        "paramType": {
                          "type": "indexedAccess",
                          "index": "K",
                          "object": "WindowEventMap"
                        },
                        "name": "ev"
                      }
                    ],
                    "ret": "any"
                  },
                  "name": "listener"
                },
                {
                  "type": "parameter",
                  "paramType": {
                    "type": "union",
                    "members": [
                      "boolean",
                      "AddEventListenerOptions"
                    ]
                  },
                  "name": "options"
                }
              ],
              "ret": "void"
            },
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "string",
                  "name": "type"
                },
                {
                  "type": "parameter",
                  "paramType": "EventListenerOrEventListenerObject",
                  "name": "listener"
                },
                {
                  "type": "parameter",
                  "paramType": {
                    "type": "union",
                    "members": [
                      "boolean",
                      "AddEventListenerOptions"
                    ]
                  },
                  "name": "options"
                }
              ],
              "ret": "void"
            }
          ]
        },
        "removeEventListener": {
          "type": "intersection",
          "members": [
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "K",
                  "name": "type"
                },
                {
                  "type": "parameter",
                  "paramType": {
                    "type": "function",
                    "parameters": [
                      {
                        "type": "parameter",
                        "paramType": "Window",
                        "name": "this"
                      },
                      {
                        "type": "parameter",
                        "paramType": {
                          "type": "indexedAccess",
                          "index": "K",
                          "object": "WindowEventMap"
                        },
                        "name": "ev"
                      }
                    ],
                    "ret": "any"
                  },
                  "name": "listener"
                },
                {
                  "type": "parameter",
                  "paramType": {
                    "type": "union",
                    "members": [
                      "boolean",
                      "EventListenerOptions"
                    ]
                  },
                  "name": "options"
                }
              ],
              "ret": "void"
            },
            {
              "type": "function",
              "parameters": [
                {
                  "type": "parameter",
                  "paramType": "string",
                  "name": "type"
                },
                {
                  "type": "parameter",
                  "paramType": "EventListenerOrEventListenerObject",
                  "name": "listener"
                },
                {
                  "type": "parameter",
                  "paramType": {
                    "type": "union",
                    "members": [
                      "boolean",
                      "EventListenerOptions"
                    ]
                  },
                  "name": "options"
                }
              ],
              "ret": "void"
            }
          ]
        }
      },
      "indexSignatures": [
        {
          "type": "indexSignature",
          "indexType": "Window",
          "indexParameters": [
            {
              "type": "parameter",
              "paramType": "number",
              "name": "index"
            }
          ]
        }
      ]
    }
  ]
});
registerTypedef('WindowSessionStorage', {
  "type": "object",
  "properties": {
    "sessionStorage": {
      "type": "atom",
      "atomType": "Storage",
      "readonly": true
    }
  }
});
registerTypedef('WindowOrWorkerGlobalScope', {
  "type": "object",
  "properties": {
    "caches": {
      "type": "atom",
      "atomType": "CacheStorage",
      "readonly": true
    },
    "crossOriginIsolated": {
      "type": "atom",
      "atomType": "boolean",
      "readonly": true
    },
    "crypto": {
      "type": "atom",
      "atomType": "Crypto",
      "readonly": true
    },
    "indexedDB": {
      "type": "atom",
      "atomType": "IDBFactory",
      "readonly": true
    },
    "isSecureContext": {
      "type": "atom",
      "atomType": "boolean",
      "readonly": true
    },
    "origin": {
      "type": "atom",
      "atomType": "string",
      "readonly": true
    },
    "performance": {
      "type": "atom",
      "atomType": "Performance",
      "readonly": true
    },
    "atob": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "string",
          "name": "data"
        }
      ],
      "ret": "string"
    },
    "btoa": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "string",
          "name": "data"
        }
      ],
      "ret": "string"
    },
    "clearInterval": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": {
            "type": "union",
            "members": [
              "number",
              "undefined"
            ]
          },
          "name": "id"
        }
      ],
      "ret": "void"
    },
    "clearTimeout": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": {
            "type": "union",
            "members": [
              "number",
              "undefined"
            ]
          },
          "name": "id"
        }
      ],
      "ret": "void"
    },
    "createImageBitmap": {
      "type": "intersection",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "ImageBitmapSource",
              "name": "image"
            },
            {
              "type": "parameter",
              "paramType": "ImageBitmapOptions",
              "name": "options"
            }
          ],
          "ret": {
            "type": "promise",
            "elementType": "ImageBitmap"
          }
        },
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "ImageBitmapSource",
              "name": "image"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "sx"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "sy"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "sw"
            },
            {
              "type": "parameter",
              "paramType": "number",
              "name": "sh"
            },
            {
              "type": "parameter",
              "paramType": "ImageBitmapOptions",
              "name": "options"
            }
          ],
          "ret": {
            "type": "promise",
            "elementType": "ImageBitmap"
          }
        }
      ]
    },
    "fetch": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": {
            "type": "union",
            "members": [
              "RequestInfo",
              "URL"
            ]
          },
          "name": "input"
        },
        {
          "type": "parameter",
          "paramType": "RequestInit",
          "name": "init"
        }
      ],
      "ret": {
        "type": "promise",
        "elementType": "Response"
      }
    },
    "queueMicrotask": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "VoidFunction",
          "name": "callback"
        }
      ],
      "ret": "void"
    },
    "reportError": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "any",
          "name": "e"
        }
      ],
      "ret": "void"
    },
    "setInterval": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "TimerHandler",
          "name": "handler"
        },
        {
          "type": "parameter",
          "paramType": "number",
          "name": "timeout"
        },
        {
          "type": "array",
          "elementType": {
            "type": "parameter",
            "paramType": {
              "type": "array",
              "elementType": "any"
            },
            "name": "arguments"
          }
        }
      ],
      "ret": "number"
    },
    "setTimeout": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "TimerHandler",
          "name": "handler"
        },
        {
          "type": "parameter",
          "paramType": "number",
          "name": "timeout"
        },
        {
          "type": "array",
          "elementType": {
            "type": "parameter",
            "paramType": {
              "type": "array",
              "elementType": "any"
            },
            "name": "arguments"
          }
        }
      ],
      "ret": "number"
    },
    "structuredClone": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "T",
          "name": "value"
        },
        {
          "type": "parameter",
          "paramType": "StructuredSerializeOptions",
          "name": "options"
        }
      ],
      "ret": "T"
    }
  }
});
registerTypedef('WindowLocalStorage', {
  "type": "object",
  "properties": {
    "localStorage": {
      "type": "atom",
      "atomType": "Storage",
      "readonly": true
    }
  }
});
registerTypedef('WindowEventHandlers', {
  "type": "object",
  "properties": {
    "onafterprint": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onbeforeprint": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onbeforeunload": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "BeforeUnloadEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ongamepadconnected": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "GamepadEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ongamepaddisconnected": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "GamepadEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onhashchange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "HashChangeEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onlanguagechange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmessage": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MessageEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmessageerror": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MessageEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onoffline": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ononline": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpagehide": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PageTransitionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpagereveal": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PageRevealEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpageshow": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PageTransitionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpageswap": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PageSwapEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpopstate": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PopStateEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onrejectionhandled": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PromiseRejectionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onstorage": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "StorageEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onunhandledrejection": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PromiseRejectionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onunload": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "WindowEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "addEventListener": {
      "type": "intersection",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "K",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "function",
                "parameters": [
                  {
                    "type": "parameter",
                    "paramType": "WindowEventHandlers",
                    "name": "this"
                  },
                  {
                    "type": "parameter",
                    "paramType": {
                      "type": "indexedAccess",
                      "index": "K",
                      "object": "WindowEventHandlersEventMap"
                    },
                    "name": "ev"
                  }
                ],
                "ret": "any"
              },
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "AddEventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        },
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "string",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": "EventListenerOrEventListenerObject",
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "AddEventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        }
      ]
    },
    "removeEventListener": {
      "type": "intersection",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "K",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "function",
                "parameters": [
                  {
                    "type": "parameter",
                    "paramType": "WindowEventHandlers",
                    "name": "this"
                  },
                  {
                    "type": "parameter",
                    "paramType": {
                      "type": "indexedAccess",
                      "index": "K",
                      "object": "WindowEventHandlersEventMap"
                    },
                    "name": "ev"
                  }
                ],
                "ret": "any"
              },
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "EventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        },
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "string",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": "EventListenerOrEventListenerObject",
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "EventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        }
      ]
    }
  }
});
registerTypedef('GlobalEventHandlers', {
  "type": "object",
  "properties": {
    "onabort": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "UIEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onanimationcancel": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "AnimationEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onanimationend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "AnimationEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onanimationiteration": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "AnimationEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onanimationstart": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "AnimationEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onauxclick": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onbeforeinput": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "InputEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onbeforematch": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onbeforetoggle": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "ToggleEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onblur": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "FocusEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncancel": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncanplay": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncanplaythrough": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onchange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onclick": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onclose": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncontextlost": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncontextmenu": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncontextrestored": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncopy": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "ClipboardEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncuechange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oncut": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "ClipboardEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondblclick": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondrag": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "DragEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondragend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "DragEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondragenter": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "DragEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondragleave": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "DragEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondragover": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "DragEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondragstart": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "DragEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondrop": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "DragEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ondurationchange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onemptied": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onended": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onerror": "OnErrorEventHandler",
    "onfocus": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "FocusEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onformdata": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "FormDataEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ongotpointercapture": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oninput": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "oninvalid": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onkeydown": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "KeyboardEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onkeypress": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "KeyboardEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onkeyup": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "KeyboardEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onload": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onloadeddata": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onloadedmetadata": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onloadstart": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onlostpointercapture": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmousedown": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmouseenter": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmouseleave": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmousemove": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmouseout": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmouseover": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onmouseup": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "MouseEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpaste": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "ClipboardEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpause": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onplay": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onplaying": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointercancel": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointerdown": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointerenter": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointerleave": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointermove": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointerout": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointerover": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointerrawupdate": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onpointerup": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "PointerEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onprogress": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "ProgressEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onratechange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onreset": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onresize": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "UIEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onscroll": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onscrollend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onsecuritypolicyviolation": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "SecurityPolicyViolationEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onseeked": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onseeking": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onselect": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onselectionchange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onselectstart": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onslotchange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onstalled": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onsubmit": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "SubmitEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onsuspend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ontimeupdate": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ontoggle": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "ToggleEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ontouchcancel": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TouchEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null",
        "undefined"
      ],
      "optional": true
    },
    "ontouchend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TouchEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null",
        "undefined"
      ],
      "optional": true
    },
    "ontouchmove": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TouchEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null",
        "undefined"
      ],
      "optional": true
    },
    "ontouchstart": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TouchEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null",
        "undefined"
      ],
      "optional": true
    },
    "ontransitioncancel": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TransitionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ontransitionend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TransitionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ontransitionrun": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TransitionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "ontransitionstart": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "TransitionEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onvolumechange": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onwaiting": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onwebkitanimationend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onwebkitanimationiteration": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onwebkitanimationstart": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onwebkittransitionend": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "Event",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "onwheel": {
      "type": "union",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "GlobalEventHandlers",
              "name": "this"
            },
            {
              "type": "parameter",
              "paramType": "WheelEvent",
              "name": "ev"
            }
          ],
          "ret": "any"
        },
        "null"
      ]
    },
    "addEventListener": {
      "type": "intersection",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "K",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "function",
                "parameters": [
                  {
                    "type": "parameter",
                    "paramType": "GlobalEventHandlers",
                    "name": "this"
                  },
                  {
                    "type": "parameter",
                    "paramType": {
                      "type": "indexedAccess",
                      "index": "K",
                      "object": "GlobalEventHandlersEventMap"
                    },
                    "name": "ev"
                  }
                ],
                "ret": "any"
              },
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "AddEventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        },
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "string",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": "EventListenerOrEventListenerObject",
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "AddEventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        }
      ]
    },
    "removeEventListener": {
      "type": "intersection",
      "members": [
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "K",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "function",
                "parameters": [
                  {
                    "type": "parameter",
                    "paramType": "GlobalEventHandlers",
                    "name": "this"
                  },
                  {
                    "type": "parameter",
                    "paramType": {
                      "type": "indexedAccess",
                      "index": "K",
                      "object": "GlobalEventHandlersEventMap"
                    },
                    "name": "ev"
                  }
                ],
                "ret": "any"
              },
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "EventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        },
        {
          "type": "function",
          "parameters": [
            {
              "type": "parameter",
              "paramType": "string",
              "name": "type"
            },
            {
              "type": "parameter",
              "paramType": "EventListenerOrEventListenerObject",
              "name": "listener"
            },
            {
              "type": "parameter",
              "paramType": {
                "type": "union",
                "members": [
                  "boolean",
                  "EventListenerOptions"
                ]
              },
              "name": "options"
            }
          ],
          "ret": "void"
        }
      ]
    }
  }
});
registerTypedef('AnimationFrameProvider', {
  "type": "object",
  "properties": {
    "cancelAnimationFrame": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "number",
          "name": "handle"
        }
      ],
      "ret": "void",
      "optional": false
    },
    "requestAnimationFrame": {
      "type": "function",
      "parameters": [
        {
          "type": "parameter",
          "paramType": "FrameRequestCallback",
          "name": "callback"
        }
      ],
      "ret": "number",
      "optional": false
    }
  }
});
registerTypedef('HTMLElementEventMap', {
  "type": "intersection",
  "members": [
    "ElementEventMap",
    "GlobalEventHandlersEventMap"
  ]
});
registerTypedef('ElementEventMap', {
  "type": "object",
  "properties": {
    "fullscreenchange": "Event",
    "fullscreenerror": "Event"
  }
});

/**
 * `keyof` over a DOM library type resolves because the transpiler harvests
 * the referenced interfaces out of TypeScript's lib.dom.d.ts (the same file
 * tsc reads): quoted event names keep their spelling, heritage rides as an
 * intersection, and the set closes over `extends` parents, so `keyof`
 * sees inherited members. Passing a browser event name where
 * `keyof HTMLElementEventMap` (or a mapped type over it) is expected no
 * longer reports a type error, while unknown names still warn. tsc
 * counter-check needs the DOM library:
 * npx tsc --noEmit --allowJs --checkJs --strict --lib es2022,dom <file>
 * which stays green if and only if each `@ts-expect-error` below is
 * consumed and nothing else errors; `*-errors.json` pins the same
 * sequence for RTI. Member types stay shallow (one event map does not drag
 * in half the library, and names outside lib.dom.d.ts still warn).
 * `keyof` over a union of maps reads the keys common to every member
 * (matching tsc): a name from only one side still warns. Constrained
 * generics resolve when the argument satisfies the bound
 * (`keyof NodeListOf<Node>` reads the inherited members).
 */
/** @typedef {keyof HTMLElementEventMap} ClickableEventName */

/**
 * @template {(...args: any[]) => any} H
 * @param {{[K in keyof HTMLElementEventMap]?: H}} handlers
 */
export function onMany(handlers) {
  const rtiTemplates = {
    "H": {
      "type": "function",
      "parameters": [
        {
          "type": "array",
          "elementType": {
            "type": "parameter",
            "paramType": {
              "type": "array",
              "elementType": "any"
            },
            "name": "args"
          }
        }
      ],
      "ret": "any"
    }
  };
  if (!inspectTypeWithTemplates(handlers, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "HTMLElementEventMap"
    },
    "element": "K",
    "result": "H",
    "question": "?",
    "optional": false
  }, 'onMany', 'handlers', rtiTemplates)) {
    youCanAddABreakpointHere();
  }
  return handlers;
}
registerClass(onMany, 'onMany');

/**
 * @param {ClickableEventName} name
 */

export function onEvent(name) {
  if (!inspectType(name, "ClickableEventName", 'onEvent', 'name')) {
    youCanAddABreakpointHere();
  }
  return name;
}
registerClass(onEvent, 'onEvent');

/**
 * @param {keyof Window} name
 */

export function onWindowProp(name) {
  if (!inspectType(name, {
    "type": "keyof",
    "argument": "Window",
    "optional": false
  }, 'onWindowProp', 'name')) {
    youCanAddABreakpointHere();
  }
  return name;
}
registerClass(onWindowProp, 'onWindowProp');

/**
 * @param {keyof (HTMLElementEventMap | WindowEventMap)} name
 */

export function onEitherMap(name) {
  if (!inspectType(name, {
    "type": "keyof",
    "argument": {
      "type": "union",
      "members": [
        "HTMLElementEventMap",
        "WindowEventMap"
      ]
    },
    "optional": false
  }, 'onEitherMap', 'name')) {
    youCanAddABreakpointHere();
  }
  return name;
}
registerClass(onEitherMap, 'onEitherMap');

/**
 * @param {ReadableStreamReadDoneResult<string>} result
 */

export function takeDone(result) {
  if (!inspectType(result, {
    "type": "reference",
    "name": "ReadableStreamReadDoneResult",
    "args": [
      "string"
    ],
    "optional": false
  }, 'takeDone', 'result')) {
    youCanAddABreakpointHere();
  }
  return result;
}
registerClass(takeDone, 'takeDone');

/**
 * @param {keyof NodeListOf<Node>} name
 */

export function onNodeListKey(name) {
  if (!inspectType(name, {
    "type": "keyof",
    "argument": {
      "type": "reference",
      "name": "NodeListOf",
      "args": [
        "Node"
      ]
    },
    "optional": false
  }, 'onNodeListKey', 'name')) {
    youCanAddABreakpointHere();
  }
  return name;
}
registerClass(onNodeListKey, 'onNodeListKey');
onEvent('click');
onMany({
  focus: () => {},
  keydown: () => {},
  pointerdown: () => {}
});
onWindowProp('document');
// @ts-expect-error: notakey is no browser event name

onEvent('notakey');
onEitherMap('click');
// @ts-expect-error: afterprint is a Window-only event name

onEitherMap('afterprint');
// @ts-expect-error: notakey is in neither map

onEitherMap('notakey');
takeDone({
  done: true,
  value: 'x'
});
// @ts-expect-error: value is no string

takeDone({
  done: true,
  value: 1
});
onNodeListKey('length');
onNodeListKey('item');
// @ts-expect-error: notakey is no NodeList key

onNodeListKey('notakey');
console.log('ok');
