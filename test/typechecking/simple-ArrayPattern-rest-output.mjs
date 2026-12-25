
/**
 * @param {number[]} arr - The number array.
 * @returns {number[]} The return value.
 */
function test([a, b, ...rest] = inspectDefault([1, 2, 3], {
  "type": "array",
  "elementType": "number",
  "optional": false
}, [], 'test', 'arr')) {
  if (arguments[0] !== undefined && !inspectType(arguments[0], {
    "type": "array",
    "elementType": "number",
    "optional": false
  }, 'test', 'arr')) {
    youCanAddABreakpointHere();
  }
  return rest;
}
registerClass(test, 'test');
const ret = test([10, 20]);
console.log('ret', ret); // Quiz for you!
