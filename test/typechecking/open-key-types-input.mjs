/**
 * Key types that stand for a whole kind of keys: `string`, `number` and template literals with an open part, in `Pick`, `Omit`, `Record`, index signatures, mapped types and indexed access.
 */
/** @typedef {{id: number, dataName: string, dataSize: string}} Item */
/** @typedef {{[name: string]: number, total: number}} Totals */
/**
 * @param {`item-${number}`} key - A numbered key.
 */
function takeKey(key) {
  return key;
}
takeKey('item-1'); // ok
// @ts-expect-error: x is no number
takeKey('item-x');
/**
 * @param {Omit<Item, `data${string}`>} item - An item without its data.
 */
function takePlainItem(item) {
  return item;
}
takePlainItem({id: 1}); // ok
// @ts-expect-error: the id is missing
takePlainItem({});
// @ts-expect-error: the data is left out of the type
takePlainItem({id: 1, dataName: 'a'});
/**
 * @param {Pick<Totals, 'total' | 'tax'>} totals - Two of many.
 */
function takeTotals(totals) {
  return totals;
}
takeTotals({total: 1, tax: 2}); // ok
// @ts-expect-error: a picked name is required, although it was open before
takeTotals({total: 1});
/**
 * @param {Record<`data-${string}` | 'id', string>} attributes - The attributes.
 */
function takeAttributes(attributes) {
  return attributes;
}
takeAttributes({'id': 'a', 'data-x': 'b'}); // ok
// @ts-expect-error: the id is missing
takeAttributes({'data-x': 'b'});
// @ts-expect-error: no such attribute
takeAttributes({id: 'a', title: 'b'});
/**
 * @param {{[Name in keyof Totals]: string}} labels - A label for every total.
 */
function takeLabels(labels) {
  return labels;
}
takeLabels({total: 'a', tax: 'b'}); // ok
// @ts-expect-error: number is not assignable to string
takeLabels({total: 'a', tax: 1});
/**
 * @param {Totals[string]} value - Any of the totals.
 */
function takeValue(value) {
  return value;
}
takeValue(1); // ok
// @ts-expect-error: string is not assignable to number
takeValue('a');
class List extends Array {
  first() {
    return this[0];
  }
}
/**
 * @param {keyof List} key - A member or an index.
 */
function takeListKey(key) {
  return key;
}
takeListKey('first'); // ok
takeListKey('length'); // ok
takeListKey(0); // ok
// @ts-expect-error: no such member
takeListKey('last');
/** @type {{[index: string]: string}} */
const names = {a: 'x'};
/**
 * @param {Record<number, string>} rows - Numbered rows.
 */
function takeRows(rows) {
  return rows;
}
takeRows({0: 'a'}); // ok
takeRows(names); // ok: a variable may have more keys
// @ts-expect-error: a is no number
takeRows({a: 'x'});
export {
  takeAttributes,
  takeKey,
  takeLabels,
  takeListKey,
  takePlainItem,
  takeRows,
  takeTotals,
  takeValue,
};
