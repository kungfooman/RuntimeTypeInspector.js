
/**
 * @param {function (number, number): number} cb
 */
function op(cb, a, b) {
  if (!inspectType(cb, {
    "type": "function",
    "parameters": [
      {
        "type": "parameter",
        "paramType": "number",
        "name": "undefined"
      },
      {
        "type": "parameter",
        "paramType": "number",
        "name": "undefined"
      }
    ],
    "ret": "number",
    "optional": false
  }, 'op', 'cb')) {
    youCanAddABreakpointHere();
  }
  return cb(a, b);
}
registerClass(op, 'op');
const ret = op((a, b) => {
  return a + b;
}, 10, 20);
console.log("ret", ret);
