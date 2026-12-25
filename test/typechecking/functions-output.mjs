
/**
 * @param {string} url
 * @param {object} options Optional parameters.
 * @param {number} [options.maxRetries] Max amount of retries.
 * @param {boolean} [options.json] Text or JSON
 * @param {object|null} [options.headers]
 */
function fetchSomething(url, {
  maxRetries = inspectDefault(0, {
    "type": "atom",
    "atomType": "number",
    "optional": true
  }, [], 'fetchSomething', 'options'),
  json = inspectDefault(true, {
    "type": "atom",
    "atomType": "boolean",
    "optional": true
  }, [], 'fetchSomething', 'options'),
  headers = inspectDefault(null, {
    "type": "union",
    "members": [
      {
        "type": "object",
        "properties": {}
      },
      "null"
    ],
    "optional": true
  }, [], 'fetchSomething', 'options')
}) {
  if (!inspectType(url, "string", 'fetchSomething', 'url')) {
    youCanAddABreakpointHere();
  }
  if (!inspectType(arguments[1], {
    "type": "object",
    "properties": {
      "maxRetries": {
        "type": "atom",
        "atomType": "number",
        "optional": true
      },
      "json": {
        "type": "atom",
        "atomType": "boolean",
        "optional": true
      },
      "headers": {
        "type": "union",
        "members": [
          {
            "type": "object",
            "properties": {}
          },
          "null"
        ],
        "optional": true
      }
    },
    "optional": false
  }, 'fetchSomething', 'options')) {
    youCanAddABreakpointHere();
  }
  function inner() {}
  registerClass(inner, 'inner');
}
registerClass(fetchSomething, 'fetchSomething');
if (true) {
  function inIf() {}
  registerClass(inIf, 'inIf');
  function inIf2() {
    return 123;
  }
  registerClass(inIf2, 'inIf2');
}
function a() {
  "use strict";
}
registerClass(a, 'a');
function b() {}
registerClass(b, 'b');
if (true) {}
if (true) {
  "use strict";
}
if (true) {
  "use strict";
  console.log("123");
}
if (true) {
  console.log("123");
}
