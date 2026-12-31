import {typeKeywords                   } from './typeKeywords.js';
import {typeKeywords as runtimeKeywords} from '../src-runtime/typeKeywords.js';
import {parse                          } from '@babel/parser';
import {parserOptions                  } from './parserOptions.js';
import {typeSourceWithRefs             } from './typeSourceWithRefs.js';
// A visible binding splices the live expression next to the name: this
// is what lets minified bundles validate by identity instead of spelling.
function testBareNameGainsRef() {
  const src = 'class Vec {} function step(d) { return d; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const out = typeSourceWithRefs('Vec', [ast.program, fn], fn);
  return out.includes('"ref": Vec') && out.includes('"name": "Vec"');
}
// No visible binding serializes exactly as before: externals, circular
// imports and template params take the runtime name fallback.
function testUnresolvableStaysPlain() {
  const src = 'function step(d) { return d; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[0];
  return typeSourceWithRefs('Vec', [ast.program, fn], fn) === JSON.stringify('Vec', null, 2);
}
// A generic spelling keeps its args and gains the binding: identity
// answers the nominal part, the runtime still checks the arguments.
function testGenericReferenceGainsRef() {
  const src = 'class Box {} function put(v) { return v; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const generic = {
    type: 'reference',
    name: 'Box',
    args: ['number'],
  };
  const out = typeSourceWithRefs(generic, [ast.program, fn], fn);
  return out.includes('"ref": Box') && out.includes('"number"');
}
// A function named `any` is no type, so the built-in type keeps its name.
function testKeyword() {
  const ast = parse('function any(x) { return x; }', parserOptions);
  const [fn] = ast.program.body;
  return typeSourceWithRefs('any', [ast.program, fn], fn) === '"any"';
}
// Both packages stand alone and keep their own list, which must not differ.
function testKeywordLists() {
  const names = [...typeKeywords];
  return names.length === runtimeKeywords.size && names.every((name) => runtimeKeywords.has(name));
}
const tests = [
  testKeywordLists,
  testKeyword,
  testBareNameGainsRef,
  testUnresolvableStaysPlain,
  testGenericReferenceGainsRef,
];
export {tests};
