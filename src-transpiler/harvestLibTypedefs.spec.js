import {expandType} from './expandType.js';
import {harvestLibTypedefs, libDeclarations, sliceDeclaration} from './harvestLibTypedefs.js';
// The DOM library index carries the event maps the issue is about.
function testLibIndexCarriesEventMaps() {
  const index = libDeclarations();
  const hasElement = index.has('HTMLElementEventMap');
  const hasWindow = index.has('WindowEventMap');
  return (
    hasElement === true &&
    hasWindow === true
  );
}
// Slicing an interface captures through the balanced close brace,
// so nested object members stay inside the slice.
function testSliceCapturesBalancedBraces() {
  const source = 'interface Box extends Base {\n  nested: {deep: number};\n}\ntrailing';
  const slice = sliceDeclaration(source, {
    kind: 'interface',
    start: 0,
  });
  return slice === 'interface Box extends Base {\n  nested: {deep: number};\n}';
}
// An alias slice stops at the depth-zero semicolon, so function-type
// semicolons inside parentheses do not cut it short.
function testAliasSliceStopsAtDepthZeroSemicolon() {
  const source = 'type Fn = (a: string) => void;\ntrailing';
  const slice = sliceDeclaration(source, {
    kind: 'type',
    start: 0,
  });
  return slice === 'type Fn = (a: string) => void;';
}
// An arrow in the alias must not confuse the scan: `=>` carries no
// nesting, so the slice still ends at the depth-zero semicolon (this
// is the `NodeFilter` shape from the DOM library).
function testFunctionAliasSurvivesArrow() {
  const source = 'type Filter = ((node: Node) => number) | { accept(node: Node): number; };\ntrailing';
  const slice = sliceDeclaration(source, {
    kind: 'type',
    start: 0,
  });
  return slice === 'type Filter = ((node: Node) => number) | { accept(node: Node): number; };';
}
// Harvesting an event map closes over its `extends` parents, so `keyof`
// sees inherited members through the intersection downstream.
function testHarvestClosesOverHeritage() {
  const {typedefs} = harvestLibTypedefs(['HTMLElementEventMap'], expandType);
  const names = Object.keys(typedefs);
  const hasSelf = names.includes('HTMLElementEventMap');
  const hasParent = names.includes('GlobalEventHandlersEventMap');
  const hasElement = names.includes('ElementEventMap');
  return (
    hasSelf === true &&
    hasParent === true &&
    hasElement === true
  );
}
// A constrained parameter list does not confuse heritage: `NodeListOf`
// closes over `NodeList` (its real parent), never over `Node` (its
// constraint target), so `keyof` sees the inherited members.
function testHarvestIgnoresConstraintExtends() {
  const {typedefs} = harvestLibTypedefs(['NodeListOf'], expandType);
  const names = Object.keys(typedefs);
  const hasSelf = names.includes('NodeListOf');
  const hasParent = names.includes('NodeList');
  const hasConstraint = names.includes('Node');
  return (
    hasSelf === true &&
    hasParent === true &&
    hasConstraint === false
  );
}
// Harvested generics keep their type parameters, so references with
// arguments instantiate downstream instead of degrading bare names to
// unregistered (`NodeListOf` records `TNode`, like the ts2js golden).
function testHarvestRecordsGenericTemplates() {
  const {typedefTemplates} = harvestLibTypedefs(['NodeListOf'], expandType);
  const params = typedefTemplates.NodeListOf;
  return (
    Array.isArray(params) === true &&
    params.join(',') === 'TNode'
  );
}
// Harvested constraints ride alongside the parameters: `NodeListOf`
// records its `Node` bound expanded, while an unconstrained generic
// records no constraints entry at all.
function testHarvestRecordsGenericConstraints() {
  const {typedefConstraints} = harvestLibTypedefs(['NodeListOf', 'ReadableStreamReadDoneResult'], expandType);
  const bound = typedefConstraints.NodeListOf;
  const none = typedefConstraints.ReadableStreamReadDoneResult;
  return (
    Array.isArray(bound) === true &&
    bound.join(',') === 'Node' &&
    none === undefined
  );
}
// Unknown names harvest nothing: references stay unresolved exactly
// like they do without the library fallback.
function testUnknownNameHarvestsNothing() {
  const {typedefs} = harvestLibTypedefs(['NotALibType'], expandType);
  return Object.keys(typedefs).length === 0;
}
export const tests = [
  testLibIndexCarriesEventMaps,
  testSliceCapturesBalancedBraces,
  testAliasSliceStopsAtDepthZeroSemicolon,
  testFunctionAliasSurvivesArrow,
  testHarvestClosesOverHeritage,
  testHarvestIgnoresConstraintExtends,
  testHarvestRecordsGenericTemplates,
  testHarvestRecordsGenericConstraints,
  testUnknownNameHarvestsNothing,
];
