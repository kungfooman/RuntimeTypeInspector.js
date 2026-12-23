
/**
 * @overload
 * @param {number} value
 * @returns {void}
 */

/**
 * @overload
 * @param {number} value
 * @param {number} more
 * @returns {void}
 */

/**
 * @param {number} value - The value.
 * @param {number} [more] - More.
 */
const run = ({
  ["run"]: (rtiParam0, rtiParam1, ...rtiOverloadRest) => {
    const rtiOverloadStore = [rtiParam0, rtiParam1, ...rtiOverloadRest];
    return ((value, more) => {
      if (!inspectOverloads(rtiOverloadStore, [
        {
          "tuple": {
            "type": "tuple",
            "elements": [
              {
                "type": "tupleMember",
                "name": "value",
                "elementType": "number"
              }
            ]
          },
          "templates": {}
        },
        {
          "tuple": {
            "type": "tuple",
            "elements": [
              {
                "type": "tupleMember",
                "name": "value",
                "elementType": "number"
              },
              {
                "type": "tupleMember",
                "name": "more",
                "elementType": "number"
              }
            ]
          },
          "templates": {}
        }
      ], 'run', 'arguments', 2)) {
        youCanAddABreakpointHere();
      }
}
    )(rtiParam0, rtiParam1, ...rtiOverloadRest);
  }
})["run"];
run(1); // ok, the wrapper lists the omitted argument as undefined

run(1, 2); // ok

// @ts-expect-error

 // ok

// @ts-expect-error
run('1');
export {run};
