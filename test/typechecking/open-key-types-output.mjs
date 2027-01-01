registerTypedef('Item', {
  "type": "object",
  "properties": {
    "id": "number",
    "dataName": "string",
    "dataSize": "string"
  }
});
registerTypedef('Totals', {
  "type": "object",
  "properties": {
    "total": "number"
  },
  "indexSignatures": [
    {
      "type": "indexSignature",
      "indexType": "number",
      "indexParameters": [
        {
          "type": "parameter",
          "paramType": "string",
          "name": "name"
        }
      ]
    }
  ]
});

/**
 * Key types that stand for a whole kind of keys: `string`, `number` and template literals with an open part, in `Pick`, `Omit`, `Record`, index signatures, mapped types and indexed access.
 */
/** @typedef {{id: number, dataName: string, dataSize: string}} Item */
/** @typedef {{[name: string]: number, total: number}} Totals */

/**
 * @param {`item-${number}`} key - A numbered key.
 */
function takeKey(key) {
  if (!inspectType(key, {
    "type": "templateLiteral",
    "quasis": [
      "item-",
      ""
    ],
    "types": [
      "number"
    ],
    "optional": false
  }, 'takeKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(takeKey, 'takeKey');
takeKey('item-1'); // ok

// @ts-expect-error: x is no number

 // ok

// @ts-expect-error: x is no number
takeKey('item-x');

/**
 * @param {Omit<Item, `data${string}`>} item - An item without its data.
 */

function takePlainItem(item) {
  if (!inspectType(item, {
    "type": "reference",
    "name": "Omit",
    "args": [
      "Item",
      {
        "type": "templateLiteral",
        "quasis": [
          "data",
          ""
        ],
        "types": [
          "string"
        ]
      }
    ],
    "optional": false
  }, 'takePlainItem', 'item')) {
    youCanAddABreakpointHere();
  }
  return item;
}
registerClass(takePlainItem, 'takePlainItem');
takePlainItem({
  id: 1
}); // ok

// @ts-expect-error: the id is missing

 // ok

// @ts-expect-error: the id is missing
takePlainItem({});
// @ts-expect-error: the data is left out of the type

takePlainItem({
  id: 1,
  dataName: 'a'
});

/**
 * @param {Pick<Totals, 'total' | 'tax'>} totals - Two of many.
 */

function takeTotals(totals) {
  if (!inspectType(totals, {
    "type": "reference",
    "name": "Pick",
    "args": [
      "Totals",
      {
        "type": "union",
        "members": [
          "'total'",
          "'tax'"
        ]
      }
    ],
    "optional": false
  }, 'takeTotals', 'totals')) {
    youCanAddABreakpointHere();
  }
  return totals;
}
registerClass(takeTotals, 'takeTotals');
takeTotals({
  total: 1,
  tax: 2
}); // ok

// @ts-expect-error: a picked name is required, although it was open before

 // ok

// @ts-expect-error: a picked name is required, although it was open before
takeTotals({
  total: 1
});

/**
 * @param {Record<`data-${string}` | 'id', string>} attributes - The attributes.
 */

function takeAttributes(attributes) {
  if (!inspectType(attributes, {
    "type": "record",
    "key": {
      "type": "union",
      "members": [
        {
          "type": "templateLiteral",
          "quasis": [
            "data-",
            ""
          ],
          "types": [
            "string"
          ]
        },
        "'id'"
      ]
    },
    "val": "string",
    "optional": false
  }, 'takeAttributes', 'attributes')) {
    youCanAddABreakpointHere();
  }
  return attributes;
}
registerClass(takeAttributes, 'takeAttributes');
takeAttributes({
  'id': 'a',
  'data-x': 'b'
}); // ok

// @ts-expect-error: the id is missing

 // ok

// @ts-expect-error: the id is missing
takeAttributes({
  'data-x': 'b'
});
// @ts-expect-error: no such attribute

takeAttributes({
  id: 'a',
  title: 'b'
});

/**
 * @param {{[Name in keyof Totals]: string}} labels - A label for every total.
 */

function takeLabels(labels) {
  if (!inspectType(labels, {
    "type": "mapping",
    "iterable": {
      "type": "keyof",
      "argument": "Totals"
    },
    "element": "Name",
    "result": "string",
    "optional": false
  }, 'takeLabels', 'labels')) {
    youCanAddABreakpointHere();
  }
  return labels;
}
registerClass(takeLabels, 'takeLabels');
takeLabels({
  total: 'a',
  tax: 'b'
}); // ok

// @ts-expect-error: number is not assignable to string

 // ok

// @ts-expect-error: number is not assignable to string
takeLabels({
  total: 'a',
  tax: 1
});

/**
 * @param {Totals[string]} value - Any of the totals.
 */

function takeValue(value) {
  if (!inspectType(value, {
    "type": "indexedAccess",
    "index": "string",
    "object": "Totals",
    "optional": false
  }, 'takeValue', 'value')) {
    youCanAddABreakpointHere();
  }
  return value;
}
registerClass(takeValue, 'takeValue');
takeValue(1); // ok

// @ts-expect-error: string is not assignable to number

 // ok

// @ts-expect-error: string is not assignable to number
takeValue('a');
class List extends Array {
  first() {
    return inspectIndexedAccess(this, 0, "List#first");
  }
}
registerClass(List, 'List');
registerTypedef('List', {
  "type": "object",
  "properties": {
    "first": "Function"
  }
});

/**
 * @param {keyof List} key - A member or an index.
 */

function takeListKey(key) {
  if (!inspectType(key, {
    "type": "keyof",
    "argument": "List",
    "optional": false
  }, 'takeListKey', 'key')) {
    youCanAddABreakpointHere();
  }
  return key;
}
registerClass(takeListKey, 'takeListKey');
takeListKey('first'); // ok

takeListKey('length'); // ok

takeListKey(0); // ok

// @ts-expect-error: no such member

 // ok

// @ts-expect-error: no such member
takeListKey('last');
/** @type {{[index: string]: string}} */

const names = {
  a: 'x'
};

/**
 * @param {Record<number, string>} rows - Numbered rows.
 */

function takeRows(rows) {
  if (!inspectType(rows, {
    "type": "record",
    "key": "number",
    "val": "string",
    "optional": false
  }, 'takeRows', 'rows')) {
    youCanAddABreakpointHere();
  }
  return rows;
}
registerClass(takeRows, 'takeRows');
takeRows({
  0: 'a'
}); // ok

takeRows(names); // ok: a variable may have more keys

// @ts-expect-error: a is no number

 // ok: a variable may have more keys

// @ts-expect-error: a is no number
takeRows({
  a: 'x'
});
export {
  takeAttributes,
  takeKey,
  takeLabels,
  takeListKey,
  takePlainItem,
  takeRows,
  takeTotals,
  takeValue
};
