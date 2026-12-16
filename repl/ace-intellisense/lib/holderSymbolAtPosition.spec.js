import {holderSymbolAtPosition} from './holderSymbolAtPosition.js';
import {specProgram, specService} from '../spec-program.js';
function holderFor(src, marker) {
  const {ts, checker, sourceFile} = specProgram(src);
  const position = src.indexOf(marker);
  const symbol = sourceFile === undefined || position === -1 ? undefined : holderSymbolAtPosition(ts, sourceFile, position + 1, checker);
  return symbol === undefined ? undefined : symbol.name;
}
// We want: the variadic alias name to resolve, because its hovered type
// links no holder while the name at the cursor still does.
function testVariadicAliasNameResolves() {
  const src = `type Double<Value> = [Value, Value];\ntype Triple<Value> = [Value, ...Double<Value>];`;
  return holderFor(src, 'Triple<') === 'Triple';
}
// We want: the generic interface name to resolve, because holders are not
// aliases only and the input must work the same way.
function testGenericInterfaceNameResolves() {
  const src = `interface Box<Item> { value: Item; }`;
  return holderFor(src, 'Box<') === 'Box';
}
// We want: the generic class name to resolve, because classes declare
// parameters the same way aliases do.
function testGenericClassNameResolves() {
  const src = `class Bag<Item> { item!: Item; }`;
  return holderFor(src, 'Bag<') === 'Bag';
}
// We want: a parameterless alias to miss, because with no parameters there
// is no input to offer.
function testPlainAliasNameMisses() {
  const src = `type X = 1 | 2;`;
  return holderFor(src, 'X') === undefined;
}
// We want: a property name to miss, because only the holder name itself
// carries the declaration with its parameters.
function testPropertyNameMisses() {
  const src = `interface Box<Item> { value: Item; }`;
  return holderFor(src, 'value:') === undefined;
}
// We want: a JSDoc generic name to resolve, because the template tag next
// to the typedef declares the input the live view specializes.
function testJsdocGenericNameResolves() {
  const src = `/** @template T\n * @typedef {T} Box */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const position = src.indexOf('Box */') + 1;
  const symbol = sourceFile === undefined ? undefined : holderSymbolAtPosition(ts, sourceFile, position, checker);
  return symbol === undefined ? false : symbol.name === 'Box';
}
// We want: a JSDoc plain name to miss, because without a template tag there
// is no input to offer and the dig stays on the resolved shape.
function testJsdocPlainNameMisses() {
  const src = `/** @typedef {1 | 2} X */\nconst keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const position = src.indexOf('X */');
  const symbol = sourceFile === undefined ? undefined : holderSymbolAtPosition(ts, sourceFile, position, checker);
  return symbol === undefined;
}
export const tests = [
  testVariadicAliasNameResolves,
  testGenericInterfaceNameResolves,
  testGenericClassNameResolves,
  testPlainAliasNameMisses,
  testPropertyNameMisses,
  testJsdocGenericNameResolves,
  testJsdocPlainNameMisses,
];
