// Destructured parameters with a default are checked through the variables
// the pattern declares, never through the property keys that select them.
/**
 * @param {{ a: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
function renamed({a: x} = {a: 1}) {
  return x + x;
}
/**
 * @param {{ a?: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
function renamedWithDefault({a: x = 2} = {}) {
  return x;
}
/**
 * @param {{ a: number; b: string; }} [param0] - The param0.
 * @returns {string} The result.
 */
function swapped({a: b, b: a} = {a: 1, b: 'one'}) {
  return a + b;
}
/**
 * @param {{ a?: { b: number; }; }} [param0] - The param0.
 * @returns {number} The result.
 */
function nested({a: {b: x} = {b: 3}} = {}) {
  return x;
}
/**
 * @param {{ a: [number, string]; }} [param0] - The param0.
 * @returns {string} The result.
 */
function nestedTuple({a: [, x]} = {a: [1, 'one']}) {
  return x;
}
/**
 * @param {number[]} [param0] - The param0.
 * @returns {number} The result.
 */
function arrayHole([, x] = [1, 2]) {
  return x;
}
/**
 * @param {{ a: number; b: number; }} [param0] - The param0.
 * @returns {number} The result.
 */
const renamedArrow = ({a: x, ...others} = {a: 1, b: 2}) => {
  return x + others.b;
};
/**
 * @template {string} Name - The name to echo.
 * @param {{ name: Name; }} param0 - The param0.
 * @returns {Name} The result.
 */
function renamedTemplate({name: label} = {name: /** @type {Name} */ ('none')}) {
  return label;
}
const a = 'b';
/**
 * A computed key is a runtime value, so the passed argument is checked as a
 * whole instead of mistaking it for the property named like the key variable.
 * @param {{ a: number; b: string; }} [param0] - The param0.
 * @returns {string} The result.
 */
function computedKey({[a]: x} = {a: 1, b: 'one'}) {
  return x;
}
renamed(); // ok
renamed({a: 10}); // ok
renamedWithDefault(); // ok
renamedWithDefault({}); // ok
swapped(); // ok
swapped({a: 2, b: 'two'}); // ok
nested(); // ok
nested({a: {b: 4}}); // ok
nestedTuple(); // ok
nestedTuple({a: [2, 'two']}); // ok
arrayHole(); // ok
arrayHole([3, 4]); // ok
renamedArrow(); // ok
renamedArrow({a: 3, b: 4}); // ok
renamedTemplate({name: 'some'}); // ok
computedKey(); // ok
computedKey({a: 2, b: 'two'}); // ok
// @ts-expect-error
renamed({a: 'renamed'});
// @ts-expect-error
renamedWithDefault({a: 'renamedWithDefault'});
// @ts-expect-error
swapped({a: 'swapped', b: 'two'});
// @ts-expect-error
nested({a: {b: 'nested'}});
// @ts-expect-error
nestedTuple({a: [2, 3]});
// @ts-expect-error
arrayHole([3, 'arrayHole']);
// @ts-expect-error
renamedArrow({a: 'renamedArrow', b: 4});
// @ts-expect-error
renamedTemplate({name: 5});
// @ts-expect-error
computedKey({a: 2, b: 3});
