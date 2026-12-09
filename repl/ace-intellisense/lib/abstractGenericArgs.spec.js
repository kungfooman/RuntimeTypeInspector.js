import {abstractGenericArgs} from './abstractGenericArgs.js';
import {abstractGenericInfo} from './abstractGenericInfo.js';
import {specProgram} from '../spec-program.js';
function paramsFor(src) {
  const {ts, checker, sourceFile} = specProgram(src);
  const decl = sourceFile === undefined ? undefined : sourceFile.statements.find((statement) => ts.isTypeAliasDeclaration(statement));
  const hovered = decl === undefined || ts.isTypeAliasDeclaration(decl) === false ? undefined : checker.getTypeFromTypeNode(decl.type);
  const info = hovered === undefined ? undefined : abstractGenericInfo(ts, hovered, checker);
  return info === undefined ? [] : info.params;
}
// We want: an unconstrained parameter to start blank, because an empty
// box invites typing while a guessed name would only error the probe.
function testUnconstrainedParameterStartsBlank() {
  const args = abstractGenericArgs(paramsFor(`type Double<T> = [T, T];`));
  return args.length === 1 && args[0] === '';
}
// We want: a constrained parameter to start at its constraint, because the
// live view can specialize immediately instead of erroring until typed.
function testConstrainedParameterStartsAtConstraint() {
  const args = abstractGenericArgs(paramsFor(`type Capped<T extends string> = [T, T];`));
  return args.length === 1 && args[0] === 'string';
}
// We want: mixed parameters to prefill positionally, because each input
// must keep its own parameter even when only some constrain.
function testMixedParametersPrefillPositionally() {
  const args = abstractGenericArgs(paramsFor(`type Mixed<T, U extends number> = [T, U];`));
  return args.length === 2 && args[0] === '' && args[1] === 'number';
}
export const tests = [
  testUnconstrainedParameterStartsBlank,
  testConstrainedParameterStartsAtConstraint,
  testMixedParametersPrefillPositionally,
];
