import {runChecks} from '../src-transpiler/runChecks.js';
/**
 * Runs a documented function and counts the reports it causes.
 * @param {string} type - The documented parameter type.
 * @param {string} parameter - Source of the destructured parameter.
 * @param {(run: Function) => *} call - Calls the function.
 * @returns {{reports: number, result: *}} Report count and call result.
 */
function runWith(type, parameter, call) {
  const src = `
    /** @param {${type}} options - The options. */
    function run(${parameter}) {
      return value;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    const result = call(scope.run);
    return {
      reports: posted.length - before,
      result,
    };
  });
}
// The passed argument never contains the default, so a wrong default has to
// be reported by itself, for the whole parameter and for a single property.
function testWrongDefaultsAreReported() {
  const outer = runWith('{a: number}', "{a: value} = {a: 'one'}", run => run());
  const inner = runWith('{b?: number}', "{b: value = 'two'}", run => run({}));
  return (
    outer.reports === 1 &&
    outer.result === 'one' &&
    inner.reports === 1 &&
    inner.result === 'two'
  );
}
// Fitting defaults are silent, and a wrong default that never applies has not
// put a wrong value anywhere yet.
function testSilentDefaults() {
  const fitting = runWith('{c?: number}', '{c: value = 1} = {}', run => run());
  const unused = runWith('{d?: number}', "{d: value = 'one'}", run => run({
    d: 2,
  }));
  return (
    fitting.reports === 0 &&
    fitting.result === 1 &&
    unused.reports === 0 &&
    unused.result === 2
  );
}
// Templates check each default against its own constraint: two defaults of
// one parameter must not share a verdict, and fitting ones stay silent.
function testTemplateConstraint() {
  const src = `
    /**
     * @template {number} Size - The size.
     * @template {string} Name - The name.
     * @param {{size?: Size, name?: Name}} options - The options.
     */
    function fitting({size = 1, name = 'one'} = {}) {
      return [size, name];
    }
    /**
     * @template {number} Size - The size.
     * @param {{size?: Size}} options - The options.
     */
    function wrong({size = 'one'} = {}) {
      return size;
    }
    const functions = {fitting, wrong};
  `;
  return runChecks(src, 'functions', (scope, {posted}) => {
    const {fitting, wrong} = scope.functions;
    const before = posted.length;
    fitting();
    const afterFitting = posted.length;
    wrong();
    return afterFitting === before && posted.length === before + 1;
  });
}
// The check must not come between an anonymous function and the variable
// JavaScript names it after.
function testFunctionKeepsItsName() {
  const arrow = runWith('{f?: Function}', '{f: value = () => 1} = {}', run => run());
  const named = runWith('{g?: Function}', '{g: value = function own() {}} = {}', run => run());
  return (
    arrow.reports === 0 &&
    arrow.result.name === 'value' &&
    named.result.name === 'own'
  );
}
export const tests = [
  testWrongDefaultsAreReported,
  testSilentDefaults,
  testTemplateConstraint,
  testFunctionKeepsItsName,
];
