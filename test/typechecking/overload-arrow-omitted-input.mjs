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
const run = (value, more) => {};
run(1); // ok, the wrapper lists the omitted argument as undefined
run(1, 2); // ok
// @ts-expect-error
run('1');
export {run};
