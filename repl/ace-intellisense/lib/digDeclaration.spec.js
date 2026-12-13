import {digDeclaration} from './digDeclaration.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {typeShapeTree} from './typeShapeTree.js';
import {specService} from '../spec-program.js';
// We want: an aliased type to resolve to its alias line, because the preview
// must show where the name was declared, not where it was used.
function testAliasTypeResolvesToAliasLine() {
  const src = `type x = 1 | 2;\ntype y = x | 3;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('y =');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'aliasName', text: 'y'}]);
  const declaration = digDeclaration(ts, hovered, undefined);
  return declaration !== undefined && ts.isTypeAliasDeclaration(declaration) && declaration.name.text === 'y';
}
// We want: a property symbol to resolve to its signature, because digging a
// member previews the member line.
function testPropertySymbolResolvesToSignature() {
  const src = `type MyObject = { prop: number };\nconst testObj: MyObject = { prop: 42 };`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('testObj');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  const declaration = digDeclaration(ts, rows[0].type, rows[0].symbol);
  return declaration !== undefined && ts.isPropertySignature(declaration) && declaration.name.getText() === 'prop';
}
// We want: the alias to win over the member symbol, because the crumb names
// the alias and the preview must agree with the crumb.
function testAliasWinsOverMemberSymbol() {
  const src = `type Zed = { q: 1 };\ntype Holder = { zed: Zed };\nconst holder: Holder = { zed: { q: 1 } };`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('holder');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  const declaration = digDeclaration(ts, rows[0].type, rows[0].symbol);
  return declaration !== undefined && ts.isTypeAliasDeclaration(declaration) && declaration.name.text === 'Zed';
}
// We want: bare handles to resolve to nothing, because a literal or a
// missing type declares no line to preview.
function testBareHandlesResolveToUndefined() {
  const src = `const answer = 42;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('answer');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  return digDeclaration(ts, hovered, undefined) === undefined && digDeclaration(ts, undefined, undefined) === undefined;
}
// We want: a handle with no declarations to fall through, because a
// library alias may report nothing in a partial program and the dig must
// show the symbol line instead of crashing. The property handle is not a
// plain alias, so it reaches the hardened lookup instead of the first rule.
function testMissingAliasDeclarationsFallThrough() {
  const src = `type Mine = { q: 1 };\nconst mine: Mine = { q: 1 };`;
  const {checker, sourceFile, ts} = specService(src);
  const offset = src.indexOf('mine:');
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'text', text: ''}]);
  const rows = typeShapeTree(ts, hovered, checker);
  const ghost = {aliasSymbol: {getDeclarations: () => undefined}};
  const declaration = digDeclaration(ts, ghost, rows[0].symbol);
  if (declaration === undefined || ts.isPropertySignature(declaration) === false) {
    return false;
  }
  return digDeclaration(ts, ghost, undefined) === undefined;
}
const tests = [
  testAliasTypeResolvesToAliasLine,
  testPropertySymbolResolvesToSignature,
  testAliasWinsOverMemberSymbol,
  testBareHandlesResolveToUndefined,
  testMissingAliasDeclarationsFallThrough,
];
export {tests};
