import {specializeTemplateText} from './specializeTemplateText.js';
// A bound placeholder specializes, because the enclosing view already
// names the value the declaration leaves bare.
function testBoundPlaceholderSpecializes() {
  const scope = {params: [{name: 'Name'}], args: ['"Bob"']};
  return specializeTemplateText('`hello ${Name}`', scope) === '`hello ${("Bob")}`';
}
// Every placeholder must resolve, because a half-bound probe would only
// answer with the checker's error instead of a shape.
function testMissingBindingStaysUnresolved() {
  const scope = {params: [{name: 'Name'}], args: ['']};
  return specializeTemplateText('`hello ${Name} and ${Other}`', scope) === undefined;
}
// A repeated placeholder fills every seat, because the same value stands
// behind each spelling.
function testRepeatedPlaceholderFillsBoth() {
  const scope = {params: [{name: 'Name'}], args: ['"Bo"']};
  return specializeTemplateText('`hello ${Name}${Name}`', scope) === '`hello ${("Bo")}${("Bo")}`';
}
// A bare outer parameter stays unresolved, because splicing it would only
// rename the bare name while the probe needs a value.
function testBareOuterParameterStaysUnresolved() {
  const scope = {params: [{name: 'Value'}], args: ['Value']};
  return specializeTemplateText('`hello ${Value}`', scope) === undefined;
}
// A nested template spelling stays unresolved, because splicing one
// template into another breaks the backtick nesting the probe must parse.
function testNestedTemplateStaysUnresolved() {
  const scope = {params: [{name: 'Name'}], args: ['`hi ${Name}`']};
  return specializeTemplateText('`hello ${Name}`', scope) === undefined;
}
// Concrete names from elsewhere splice through, because the probe program
// shares the file scope and resolves them the same way.
function testConcreteReferenceSplicesThrough() {
  const scope = {params: [{name: 'Name'}], args: ['Todo']};
  return specializeTemplateText('`hello ${Name}`', scope) === '`hello ${(Todo)}`';
}
// Plain text is not a template, because without a placeholder there is
// nothing to fill.
function testPlainTextStaysUnresolved() {
  const scope = {params: [{name: 'Name'}], args: ['"Bob"']};
  return specializeTemplateText('"hello Bob"', scope) === undefined;
}
// A missing scope stays unresolved, because with no enclosing view every
// placeholder is bare by definition.
function testMissingScopeStaysUnresolved() {
  return specializeTemplateText('`hello ${Name}`', undefined) === undefined;
}
export const tests = [testBoundPlaceholderSpecializes, testMissingBindingStaysUnresolved, testRepeatedPlaceholderFillsBoth, testBareOuterParameterStaysUnresolved, testNestedTemplateStaysUnresolved, testConcreteReferenceSplicesThrough, testPlainTextStaysUnresolved, testMissingScopeStaysUnresolved];
