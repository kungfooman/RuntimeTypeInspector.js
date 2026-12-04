import {heritageBases} from './heritageBases.js';
// Heritage splits top-level commas only, so generic arguments survive
// intact and each part contributes its leading identifier.
function testHeritageSplitsTopLevelCommas() {
  const slice = 'interface EventMap extends A, B<C, D>, E {\n}';
  const bases = heritageBases(slice);
  return bases.join(',') === 'A,B,E';
}
// A bare interface without parents yields no bases.
function testBareInterfaceYieldsNothing() {
  const slice = 'interface Lonely {\n  name: string;\n}';
  return heritageBases(slice).length === 0;
}
// A conditional `extends` in a type alias is not heritage: only an
// `interface` head produces bases.
function testConditionalAliasYieldsNothing() {
  const slice = 'type Picked = A extends B ? C : D;';
  return heritageBases(slice).length === 0;
}
// A constraint `extends` inside the parameter list is not heritage:
// only the depth-zero `extends` contributes parents, so the lib.dom
// `NodeListOf` shape closes over `NodeList`, never over `Node`.
function testConstraintExtendsIsNotHeritage() {
  const slice = 'interface NodeListOf<TNode extends Node> extends NodeList {\n}';
  const bases = heritageBases(slice);
  return bases.join(',') === 'NodeList';
}
// Defaults and nested arguments stay inside the parameter list, so a
// defaulted constraint still yields the real parent (`ProgressEvent`
// shape from lib.dom).
function testDefaultedConstraintYieldsRealParent() {
  const slice = 'interface ProgressEvent<T extends EventTarget = EventTarget> extends Event {\n}';
  const bases = heritageBases(slice);
  return bases.join(',') === 'Event';
}
// A name merely containing `extends` contributes no heritage: the match
// needs a non-word character before the keyword.
function testNameContainingExtendsYieldsNothing() {
  const slice = 'interface myextends {\n}';
  return heritageBases(slice).length === 0;
}
export const tests = [
  testHeritageSplitsTopLevelCommas,
  testBareInterfaceYieldsNothing,
  testConditionalAliasYieldsNothing,
  testConstraintExtendsIsNotHeritage,
  testDefaultedConstraintYieldsRealParent,
  testNameContainingExtendsYieldsNothing,
];
