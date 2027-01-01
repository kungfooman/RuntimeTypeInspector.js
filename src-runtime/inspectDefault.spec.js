import {parse         } from '@babel/parser';
import {Asserter      } from '../src-transpiler/Asserter.js';
import {expandType    } from '../src-transpiler/expandType.js';
import {inspectDefault} from './inspectDefault.js';
import {runChecks     } from '../src-transpiler/runChecks.js';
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
  const plain = runWith('{f?: Function}', '{f: value = function() {}} = {}', run => run());
  const klass = runWith('{f?: Function}', '{f: value = class {}} = {}', run => run());
  const named = runWith('{g?: Function}', '{g: value = function own() {}} = {}', run => run());
  const inferred = [arrow, plain, klass].every(({result}) => result.name === 'value');
  return arrow.reports === 0 && inferred && named.result.name === 'own';
}
// Defaults outside a parameter have no documented type, with or without a
// function around them, so they stay plain code.
function testDefaultsOutsideParameters() {
  const src = `
    const [first = 1] = [];
    /**
     * @param {{size?: number}} options - The options.
     */
    function run(options) {
      const {size = 'text'} = options;
      return [first, size];
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    const result = scope.run({});
    return result.join() === '1,text' && posted.length === before;
  });
}
// An ignored parameter is ignored completely, its defaults included.
function testIgnoredParameter() {
  const src = `
    /**
     * @ignoreRTI options
     * @param {{size?: number}} options - The options.
     */
    function run({size = 'wrong'} = {}) {
      return size;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    scope.run();
    return posted.length === before;
  });
}
// Overloads describe the callers. The default belongs to the implementation,
// so its own documentation decides, and only when the default applies.
function testOverloadedImplementation() {
  const src = `
    /**
     * @overload
     * @param {{size?: number}} options
     * @returns {void}
     */
    /**
     * @param {{size?: number}} options - The options.
     */
    function run({size = 'wrong'}) {
      return void size;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const {run} = scope;
    const before = posted.length;
    run({
      size: 1,
    });
    const afterValid = posted.length;
    run({});
    return afterValid === before && posted.length === before + 1;
  });
}
// A type without a claim about the position is no mistake in the code, so not
// even the console may hear about it.
function testUntypedPositionIsSilent() {
  const {warn} = console;
  let warnings = 0;
  console.warn = () => warnings++;
  try {
    return inspectDefault(1, 'any', ['a'], 'test', 'options') === 1 && warnings === 0;
  } finally {
    console.warn = warn;
  }
}
// A pattern has no name to pass on, so an anonymous function stays nameless.
function testPatternGivesNoName() {
  const {result} = runWith('{f?: Function}', '{f: {name: value} = () => 1} = {}', run => run());
  return result === '';
}
// The name of a computed property is open until runtime, so no documented type
// can be claimed for its default and the code must keep working.
function testComputedPropertyIsUnchecked() {
  const src = `
    const key = 'size';
    /** @param {{size?: number}} options - The options. */
    function run({[key]: value = 'text'}) {
      return value;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    return scope.run({}) === 'text' && posted.length === before;
  });
}
// Ignoring one parameter says nothing about the others.
function testOtherParameterIgnored() {
  const src = `
    /**
     * @ignoreRTI first
     * @param {{size?: number}} first - Ignored.
     * @param {{size?: number}} second - Checked.
     */
    function run({size: x = 'one'}, {size: y = 'two'}) {
      return x + y;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    scope.run({}, {});
    return posted.length === before + 1;
  });
}
// A named parameter is no pattern. When its documentation has another name,
// that type may belong to something else, so its default stays unchecked.
function testMisnamedParameterIsUnchecked() {
  const src = `
    /** @param {number} documented - The value. */
    function run(actual = 'text') {
      return actual;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    return scope.run() === 'text' && posted.length === before;
  });
}
// A class template types defaults in methods as well, by its constraint.
function testClassTemplate() {
  const src = `
    /** @template {number} Size - The size type. */
    class Box {
      /** @param {{size?: Size}} options - The options. */
      resize({size = 'text'}) {
        return size;
      }
      /** @param {{size?: Size}} options - The options. */
      shrink({size = 1}) {
        return size;
      }
    }
  `;
  return runChecks(src, 'Box', (scope, {posted}) => {
    const {Box} = scope;
    const box = new Box();
    const before = posted.length;
    box.resize({});
    const afterWrong = posted.length;
    box.shrink({});
    return afterWrong === before + 1 && posted.length === afterWrong;
  });
}
// A location on the ignore list is a known false positive, defaults included.
function testIgnoredLocation() {
  const src = `
    /** @param {{size?: number}} options - The options. */
    function run({size = 'text'}) {
      return size;
    }
  `;
  const convert = (ignoreLocations) => {
    const asserter = new Asserter({
      expandType,
      addHeader: false,
      ignoreLocations,
    });
    return asserter.toSource(parse(src));
  };
  const ignored = convert(['run']);
  const checked = convert([]);
  return !ignored.includes('inspectDefault(') && checked.includes('inspectDefault(');
}
// Documentation in another order names a parameter that exists elsewhere. Its
// type belongs to that one and must not judge the default of the pattern.
function testSwappedDocumentation() {
  const src = `
    /**
     * @param {number} count - The count.
     * @param {{size?: number}} options - The options.
     */
    function run({size = 1} = {}, count = 2) {
      return size + count;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    return scope.run() === 3 && posted.length === before;
  });
}
// Defaults are code like any other, so a literal passed to a call inside one
// is fresh and its excess property gets reported.
function testCallInsideDefault() {
  const src = `
    /** @param {{size?: number}} options - The options. */
    function measure(options) {
      return 1;
    }
    /** @param {{size?: number}} options - The options. */
    function run({size = measure({size: 1, extra: 2})}) {
      return size;
    }
  `;
  return runChecks(src, 'run', (scope, {posted}) => {
    const before = posted.length;
    scope.run({});
    return posted.length === before + 1;
  });
}
// The type in the emitted call follows the indentation of its surroundings,
// so a method shows it one level deeper than a function does.
function testEmissionFollowsIndentation() {
  const parameter = '{size = 1}';
  const comment = '/** @param {Partial<{size: number}>} options - The options. */';
  const depthOf = (src) => {
    const asserter = new Asserter({
      expandType,
      addHeader: false,
    });
    const out = asserter.toSource(parse(src));
    const [indentation] = out.match(/^ *(?="type": "reference")/m);
    return indentation.length;
  };
  const outer = depthOf(`${comment}\nfunction run(${parameter}) {}`);
  const inner = depthOf(`class Box {\n${comment}\nrun(${parameter}) {}\n}`);
  return inner > outer;
}
export const tests = [
  testEmissionFollowsIndentation,
  testSwappedDocumentation,
  testCallInsideDefault,
  testPatternGivesNoName,
  testComputedPropertyIsUnchecked,
  testOtherParameterIgnored,
  testMisnamedParameterIsUnchecked,
  testClassTemplate,
  testIgnoredLocation,
  testUntypedPositionIsSilent,
  testDefaultsOutsideParameters,
  testIgnoredParameter,
  testOverloadedImplementation,
  testWrongDefaultsAreReported,
  testSilentDefaults,
  testTemplateConstraint,
  testFunctionKeepsItsName,
];
