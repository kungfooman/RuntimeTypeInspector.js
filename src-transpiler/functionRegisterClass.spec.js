import {addTypeChecks} from './addTypeChecks.js';
import {expandType   } from './expandType.js';
// Function-style constructors (cannon.js builds its classes from
// `function World()` plus prototype writes) must register like class
// declarations do: without registration a bundled rename (`World` to
// `World$1`) breaks every name-based check in modules that never
// required the class, because the identity fast path (`ref`) only
// fires when the binding is in scope.
/**
 * Counts exact occurrences of a needle in converted output.
 * @param {string} out - Converted code.
 * @param {string} needle - Snippet to count.
 * @returns {number} Occurrence count.
 */
function countIn(out, needle) {
  return out.split(needle).length - 1;
}
function testNamedFunctionRegisters() {
  // A named function emits one canonical registration, so the string
  // registry keeps the pre-bundle spelling under renames.
  const src = 'function World() {\n}\n';
  const out = addTypeChecks(src, {expandType});
  return countIn(out, 'registerClass(World, \'World\');') === 1;
}
function testAsyncFunctionSkips() {
  // Async functions cannot be constructed (no `prototype`), so an
  // `instanceof` read against one throws: they stay unregistered. The
  // header import names the helper, so the test reads the call form.
  const src = 'async function fetchWorld() {\n}\n';
  const out = addTypeChecks(src, {expandType});
  return out.includes('registerClass(') === false;
}
function testGeneratorFunctionSkips() {
  // Generator functions cannot be constructed either: same skip.
  const src = 'function* worldSteps() {\n}\n';
  const out = addTypeChecks(src, {expandType});
  return out.includes('registerClass(') === false;
}
function testExportedFunctionRegisters() {
  // The registration rides along with the export: bundlers hoist
  // `export function World`, so the class name survives the bundle.
  const src = 'export function World() {\n}\n';
  const out = addTypeChecks(src, {expandType});
  return countIn(out, 'registerClass(World, \'World\');') === 1;
}
export const tests = [
  testNamedFunctionRegisters,
  testAsyncFunctionSkips,
  testGeneratorFunctionSkips,
  testExportedFunctionRegisters,
];
