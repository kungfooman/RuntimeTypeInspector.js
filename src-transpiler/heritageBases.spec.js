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
export const tests = [
  testHeritageSplitsTopLevelCommas,
  testBareInterfaceYieldsNothing,
  testConditionalAliasYieldsNothing,
];
