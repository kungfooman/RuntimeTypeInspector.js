import {validateType} from './validateType.js';
import {classes, registerClass} from './registerClass.js';
import {runChecks} from '../src-transpiler/runChecks.js';
const warn = () => undefined;
/**
 * Cleans registry entries a test registered.
 * @param {string[]} names - Names to delete.
 * @returns {void} Nothing.
 */
function cleanup(names) {
  for (const name of names) {
    delete classes[name];
  }
}
// Cannon.js builds classes from `function World()` plus prototype writes,
// and checking modules often never require the class (World would be
// circular): those sites emit the bare name with no `ref`. The defining
// module still registers the constructor, so the registry `instanceof`
// branch accepts the instance even when a bundler renamed the binding.
function testRenamedFunctionConstructorPassesByName() {
  // A function-style constructor whose runtime name is mangled (rollup
  // scope-hoisting `World` to `World$1`) still validates against the
  // canonical spelling once the defining module registers it.
  function MangledWorld() {}
  Object.defineProperty(MangledWorld, 'name', {
    value: 'World$1',
  });
  registerClass(MangledWorld, 'World');
  try {
    return validateType(new MangledWorld(), 'World', 'loc', 'arg', true, warn, 0) === true;
  } finally {
    cleanup(['World']);
  }
}
function testRenamedFunctionConstructorRejectsOther() {
  // Registration is nominal, not a shape pass: an unrelated value still
  // fails the bare-name check.
  function MangledWorld() {}
  Object.defineProperty(MangledWorld, 'name', {
    value: 'World$1',
  });
  registerClass(MangledWorld, 'World');
  try {
    const x = 1;
    const notAWorld = {x};
    return validateType(notAWorld, 'World', 'loc', 'arg', true, warn, 0) === false;
  } finally {
    cleanup(['World']);
  }
}
function testEmittedFunctionRegistersEndToEnd() {
  // The transpiler emits the registration the runtime branch above
  // needs: a cannon-shaped check (a `function World`-style constructor
  // validated by bare name after a bundled rename, with the parameter
  // shadowing the binding so no `ref` attaches) runs with zero
  // warnings. The `defineProperty` stands in for the bundler: the
  // transpiler sees the pre-bundle spelling and registers it, then the
  // bundle renames the binding out from under the checks.
  const src = `function World() {
    this.x = 1;
  }
  Object.defineProperty(World, 'name', {value: 'World$1'});
  /** @param {World} World - The world. */
  function takeWorld(World) {
    return World;
  }
  takeWorld(new World());`;
  return runChecks(src, 'takeWorld', (scope, {hits, posted}) => (
    typeof scope.takeWorld === 'function' && hits.length === 0 && posted.length === 0
  ));
}
const tests = [
  testRenamedFunctionConstructorPassesByName,
  testRenamedFunctionConstructorRejectsOther,
  testEmittedFunctionRegistersEndToEnd,
];
export {tests};
