import {typedefWrittenType} from './typedefWrittenType.js';
import {specService} from '../spec-program.js';
// We want: a TypeScript alias to return its right hand side, because the
// written reference rebuilds the inputs the evaluated type spreads away.
function testTsAliasReturnsType() {
  const src = `type Box<T> = T;\ntype X = Box<6>;`;
  const {ts, checker, sourceFile} = specService(src, 'example.ts');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'X');
  const node = typedefWrittenType(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]);
  return node !== undefined && ts.isTypeReferenceNode(node) && node.getText() === 'Box<6>';
}
// We want: a JSDoc alias to return its expression inner type, because the
// typedef tag wraps the same reference one level deeper than TypeScript.
function testJsdocAliasReturnsType() {
  const src = `/** @template T\n * @typedef {T} Box */\n/** @typedef {Box<6>} X */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'X');
  const node = typedefWrittenType(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]);
  return node !== undefined && ts.isTypeReferenceNode(node) && node.getText() === 'Box<6>';
}
// We want: a JSDoc union to return its union node, because member boxing
// reads the same written shape TypeScript aliases expose directly.
function testJsdocUnionReturnsType() {
  const src = `/** @typedef {1 | 2} X */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'X');
  const node = typedefWrittenType(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]);
  return node !== undefined && ts.isUnionTypeNode(node);
}
// We want: a non typedef to resolve nothing, because only aliases spell a
// written type to dig back into.
function testNonTypedefResolvesUndefined() {
  const src = `interface Box<Item> { value: Item; }`;
  const {ts, checker, sourceFile} = specService(src, 'example.ts');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.Interface).find((candidate) => candidate.name === 'Box');
  return typedefWrittenType(ts, symbol === undefined ? undefined : symbol.getDeclarations()[0]) === undefined;
}
export const tests = [
  testTsAliasReturnsType,
  testJsdocAliasReturnsType,
  testJsdocUnionReturnsType,
  testNonTypedefResolvesUndefined,
];
