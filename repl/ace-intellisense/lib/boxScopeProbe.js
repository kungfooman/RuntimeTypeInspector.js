import {scopeAliasText} from './scopeAliasText.js';
import {scopeParamsIn} from './scopeParamsIn.js';
/**
 * Plans the probe that evaluates one written box under the view's inputs,
 * because clicking `hello ${Name}` or `[B, A]` in a declaration preview
 * should show what it becomes with the values typed above, not its bare
 * parameters. A reference like `Double<Value>` declines, because it opens
 * its own generic view whose inputs inherit the outer values. The box must mention at least one parameter and every
 * mentioned one needs a value; parameters the box does not mention take
 * `never` when blank, which satisfies any constraint and cannot leak into
 * a body that never names them. Whether the values themselves make sense
 * (an unknown name, a constraint violation) is the checker's verdict on
 * the probe, not something decided here.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {string} exampleFile - The service file name, deciding the spelling.
 * @param {import('typescript').Node} written - The box's written type node.
 * @param {{params: Array<{name: string, symbol: import('typescript').Symbol|undefined, constraintNode?: import('typescript').TypeNode}>, args: Array<string>}|undefined} scope - The view parameters and their live values.
 * @returns {{prelude: string, reference: string}|undefined} The scratch alias and its application, if the box is bound.
 * @example
 * // input: type Greet<Name extends string> = `hello ${Name}`; with Name = "Bob"
 * boxScopeProbe(ts, checker, 'example.ts', templateNode, scope);
 * // returns {prelude: '\ntype __DigScope__<Name extends string> = `hello ${Name}`;\n', reference: '__DigScope__<"Bob">'}
 */
export function boxScopeProbe(ts, checker, exampleFile, written, scope) {
  if (scope === undefined || ts.isTypeReferenceNode(written)) {
    return undefined;
  }
  const mentioned = scopeParamsIn(ts, checker, written, scope.params);
  if (mentioned.length === 0) {
    return undefined;
  }
  const blank = mentioned.some((index) => {
    const value = scope.args[index];
    return value === undefined || value.trim() === '';
  });
  if (blank) {
    return undefined;
  }
  const params = scope.params.map((param) => {
    const {constraintNode} = param;
    const constraint = constraintNode === undefined ? undefined : constraintNode.getText();
    return {name: param.name, constraint};
  });
  const values = scope.params.map((param, index) => {
    const value = scope.args[index];
    if (value === undefined || value.trim() === '') {
      return 'never';
    }
    return value;
  });
  const scopeName = '__DigScope__';
  return {
    prelude: scopeAliasText(exampleFile, scopeName, params, written.getText()),
    reference: scopeName + '<' + values.join(', ') + '>',
  };
}
