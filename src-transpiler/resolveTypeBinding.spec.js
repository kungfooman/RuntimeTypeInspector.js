import {parse             } from '@babel/parser';
import {parserOptions     } from './parserOptions.js';
import {resolveTypeBinding} from './resolveTypeBinding.js';
function testResolvesClassInScope() {
  const src = 'class Vec {} function step(d) { return d; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const asserter = {
    parents: [ast.program, fn],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(asserter.parents, fn, 'Vec') === 'Vec';
}
function testResolvesDestructuredRequire() {
  const src = 'const {Vec, Body} = require("./shapes.js"); function step(b) { return b; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const asserter = {
    parents: [ast.program, fn],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(asserter.parents, fn, 'Vec') === 'Vec';
}
function testUnresolvableStaysUndefined() {
  const src = 'function step(d) { return d; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[0];
  const a2 = {
    parents: [ast.program, fn],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(a2.parents, fn, 'Vec') === undefined;
}
function testTemplateParamHasNoBinding() {
  const src = 'class Box {} function put(v) { return v; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const asserter = {
    parents: [ast.program, fn],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(asserter.parents, fn, 'K') === undefined;
}
function testDottedNameNeverResolves() {
  const src = 'const NS = {}; function step(d) { return d; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const asserter = {
    parents: [ast.program, fn],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(asserter.parents, fn, 'NS.Vec') === undefined;
}
function testNestedBlockDeclarationResolves() {
  // Declarations inside a block count only within that block: a check
  // inside the block sees the block-local `Inner`, while a check in a
  // later sibling statement does not. This pins the innermost-first
  // walk through real nesting instead of a flat program scan.
  const src = 'function step(d) { { class Inner {} } return d; }';
  const ast = parse(src, parserOptions);
  const outer = ast.program.body[0];
  const block = outer.body.body[0];
  const tail = outer.body.body[1];
  const innerAsserter = {
    parents: [ast.program, outer, block],
    toSource: (n) => n?.name ?? '',
  };
  const fromInside = resolveTypeBinding(innerAsserter.parents, block, 'Inner');
  const outerAsserter = {
    parents: [ast.program, outer, tail],
    toSource: (n) => n?.name ?? '',
  };
  const fromSibling = resolveTypeBinding(outerAsserter.parents, tail, 'Inner');
  return fromInside === 'Inner' && fromSibling === undefined;
}
function testShadowedParamHidesOuterClass() {
  // A same-named parameter reads the argument at runtime, not the class,
  // so the live binding must not escape: the name fallback decides.
  const src = 'class Vec {} function take(Vec, v) { return v; }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const asserter = {
    parents: [ast.program, fn],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(asserter.parents, fn, 'Vec') === undefined;
}
function testShadowedArrowParamHidesOuterClass() {
  // Arrows bind params the same way: the shadow hides the outer class.
  const src = 'class Vec {} const take = (Vec, v) => v;';
  const ast = parse(src, parserOptions);
  const arrow = ast.program.body[1].declarations[0].init;
  const asserter = {
    parents: [ast.program, arrow],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(asserter.parents, arrow, 'Vec') === undefined;
}
function testCatchBindingHidesOuterClass() {
  // A catch binding shadows within its block: the check inside the block
  // must not read the outer class through the live binding.
  const src = 'class Vec {} function step() { try {} catch (Vec) { return Vec; } }';
  const ast = parse(src, parserOptions);
  const fn = ast.program.body[1];
  const clause = fn.body.body[0].handler;
  const block = clause.body;
  const asserter = {
    parents: [ast.program, fn, clause, block],
    toSource: (n) => n?.name ?? '',
  };
  return resolveTypeBinding(asserter.parents, block, 'Vec') === undefined;
}
const tests = [
  testResolvesClassInScope,
  testResolvesDestructuredRequire,
  testUnresolvableStaysUndefined,
  testTemplateParamHasNoBinding,
  testDottedNameNeverResolves,
  testNestedBlockDeclarationResolves,
  testShadowedParamHidesOuterClass,
  testShadowedArrowParamHidesOuterClass,
  testCatchBindingHidesOuterClass,
];
export {tests};
