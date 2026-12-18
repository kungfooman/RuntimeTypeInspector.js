import {headerTokens} from './headerTokens.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {expandedTypeString} from './expandedTypeString.js';
import {specProgram, specService} from '../spec-program.js';
function tokensFor(src, marker, root) {
  const {ts, checker, sourceFile} = specService(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf(marker), [{kind: 'text', text: ''}]);
  const tokens = hovered === undefined ? [] : headerTokens(ts, checker, hovered, root);
  return {ts, checker, hovered, tokens, joined: tokens.map((token) => token.text).join('')};
}
function renderedFor(src, marker) {
  const {ts, checker, tokens} = tokensFor(src, marker);
  return {ts, checker, joined: tokens.map((token) => token.text).join('')};
}
// We want: a mapped header to link every name, because clicking title must
// dig the property and clicking string must dig the shape. The real lib
// program is needed here, because Pick itself lives there.
function testObjectHeaderLinksEveryName() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf('todo: TodoPreview'), [{kind: 'text', text: ''}]);
  const tokens = hovered === undefined ? [] : headerTokens(ts, checker, hovered);
  const joined = tokens.map((token) => token.text).join('');
  const plain = hovered === undefined ? false : joined === expandedTypeString(ts, hovered, checker, false, 0);
  const title = tokens.find((token) => token.text === 'title');
  const shape = tokens.find((token) => token.text === 'string');
  return plain && title !== undefined && title.link === 'property' && title.symbol !== undefined && title.symbol.name === 'title' && shape !== undefined && shape.link === 'type' && shape.type !== undefined && checker.typeToString(shape.type) === 'string';
}
// We want: a named type to stay one linked token, because Todo already fits
// the header and its members live in the rows below.
function testNamedTypeStaysOneToken() {
  const src = `interface Todo { title: string; }\nconst todo: Todo = { title: "a" };`;
  const {tokens, joined} = tokensFor(src, 'todo: Todo');
  return joined === 'Todo' && tokens.length === 1 && tokens[0].link === 'type' && tokens[0].symbol !== undefined && tokens[0].symbol.name === 'Todo';
}
// We want: a union header to match the flat renderer, because tokenizing
// must never reword what the rows already show.
function testUnionHeaderMatchesFlatRenderer() {
  const src = `type x = 1 | 2;\nconst v: x = 1;`;
  const {joined} = renderedFor(src, 'v: x');
  return joined === '1 | 2';
}
// We want: a boolean to stay one linked token, because false and true are
// storage while boolean is the shape.
function testBooleanHeaderStaysOneToken() {
  const src = `const flag: boolean = true;`;
  const {tokens, joined} = tokensFor(src, 'flag: boolean');
  return joined === 'boolean' && tokens.length === 1 && tokens[0].link === 'type';
}
// We want: a function to link its return type, because a single token for
// the viewed function points at the screen itself and the guard renders it
// dead, while the return token leads somewhere. The rows keep the
// parameters, but the header must stay fruitful on its own.
function testFunctionHeaderLinksReturnType() {
  const src = `type F = () => string;\nconst f: F = () => "hi";`;
  const {ts, checker, hovered, tokens, joined} = tokensFor(src, 'f: F');
  const plain = hovered === undefined ? false : joined === expandedTypeString(ts, hovered, checker, false, 0);
  const shape = allTokens(tokens).find((token) => token.text === 'string');
  return plain && joined === '() => string' && shape !== undefined && shape.link === 'type' && shape.type !== undefined;
}
// We want: a function to link every parameter type, because clicking
// `string` must dig the shape while the parameter name stays plain text.
function testFunctionHeaderLinksParameterTypes() {
  const src = `declare function take(cb: (a: string, b: number) => boolean): void;`;
  const {ts, checker, hovered, tokens, joined} = tokensFor(src, 'cb: (a: string');
  const plain = hovered === undefined ? false : joined === expandedTypeString(ts, hovered, checker, false, 0);
  const flat = allTokens(tokens);
  const shapes = flat.filter((token) => token.link === 'type');
  const names = flat.filter((token) => token.text === 'a: ' || token.text === 'b: ');
  return plain && joined === '(a: string, b: number) => boolean' && shapes.length === 3 && names.every((name) => name.link === undefined);
}
// We want: overloads to break into signatures, because the viewed overload
// set is dead as one token while every signature part leads somewhere.
function testOverloadedFunctionHeaderBreaksSignatures() {
  const src = `type Over = { (a: string): number; (a: number): string };\ndeclare const o: Over;`;
  const {ts, checker, hovered, tokens, joined} = tokensFor(src, 'o: Over');
  const plain = hovered === undefined ? false : joined === expandedTypeString(ts, hovered, checker, false, 0);
  const shapes = allTokens(tokens).filter((token) => token.link === 'type');
  return plain && joined === '{ (a: string): number; (a: number): string; }' && shapes.length === 4;
}
// We want: the function header to nest boxes, because the whole signature
// digs the function while the return token digs the shape on its own.
function testFunctionHeaderNestsWholeAndParts() {
  const src = `type F = () => string;\nconst f: F = () => "hi";`;
  const {tokens} = tokensFor(src, 'f: F');
  const whole = tokens.length === 1 ? tokens[0] : undefined;
  const inner = whole === undefined || whole.parts === undefined ? undefined : allTokens(whole.parts).find((token) => token.text === 'string');
  const kept = whole !== undefined && whole.symbol !== undefined && whole.symbol.name === 'F';
  return whole !== undefined && whole.type !== undefined && whole.text === '() => string' && kept && inner !== undefined && inner.type !== undefined;
}
// We want: a self-referential function to terminate, because the alias
// names itself and the breakdown would otherwise recurse forever.
function testSelfReferentialFunctionHeaderTerminates() {
  const src = `type F = () => F;\ndeclare const f: F;`;
  const {tokens, joined} = tokensFor(src, 'f: F');
  const shape = allTokens(tokens).find((token) => token.text === 'F');
  return joined === '() => F' && shape !== undefined && shape.link === 'type';
}
// We want: the viewed method to break into parts, because its single token
// points at the screen itself and the guard renders it dead, while the
// crumb keeps the name and the number token leads somewhere.
function testViewedMethodHeaderLinksReturnType() {
  const {ts, checker, fn} = methodType(`interface M { m(a: string): number; }\ndeclare const mm: M;`, 'mm: M', 'm');
  const tokens = fn === undefined ? [] : headerTokens(ts, checker, fn, true);
  const joined = tokens.map((token) => token.text).join('');
  const shape = allTokens(tokens).find((token) => token.text === 'number');
  const dropped = tokens.length === 1 && tokens[0].symbol === undefined;
  return joined === '(a: string) => number' && dropped && shape !== undefined && shape.link === 'type' && shape.type !== undefined;
}
// We want: a nested method to break into parts too, because one line of
// parts never floods the way nested objects would, and the number token
// must stay clickable in the property view itself.
function testNestedMethodHeaderBreaksIntoParts() {
  const {ts, checker, fn} = methodType(`interface M { m(a: string): number; }\ndeclare const mm: M;`, 'mm: M', 'm');
  const tokens = fn === undefined ? [] : headerTokens(ts, checker, fn);
  const joined = tokens.map((token) => token.text).join('');
  const shape = allTokens(tokens).find((token) => token.text === 'number');
  return joined === '(a: string) => number' && shape !== undefined && shape.link === 'type' && shape.type !== undefined;
}
/** @import {HeaderToken} from './headerTokens.js'; */
/** @param {Array<HeaderToken>} tokens @returns {Array<HeaderToken>} */
function allTokens(tokens) {
  /** @type {Array<HeaderToken>} */
  const flat = [];
  tokens.forEach((token) => {
    flat.push(token);
    if (token.parts !== undefined) {
      allTokens(token.parts).forEach((nested) => {
        flat.push(nested);
      });
    }
  });
  return flat;
}
function methodType(src, marker, name) {
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf(marker), [{kind: 'text', text: ''}]);
  const properties = hovered === undefined ? [] : hovered.getProperties();
  const prop = properties.find((property) => property.name === name);
  const fn = prop === undefined ? undefined : checker.getTypeOfSymbol(prop);
  return {ts, checker, fn};
}
// We want: a mutual function cycle to terminate, because two aliases can
// name each other and each unfolding must still end at a linked token.
function testMutualFunctionCycleTerminates() {
  const src = `type A = () => B;\ntype B = () => A;\ndeclare const a: A;`;
  const {tokens, joined} = tokensFor(src, 'a: A');
  const shapes = allTokens(tokens).filter((token) => token.link === 'type');
  return joined === '() => () => A' && shapes.length === 1 && shapes[0].type !== undefined;
}
// We want: a nested header to match the flat renderer, because parity keeps
// the token line a strict subset of the old text.
function testNestedHeaderMatchesFlatRenderer() {
  const src = `const o: { inner: { x: number; }; tag: string } = { inner: { x: 1 }, tag: "a" };`;
  const {ts, checker, hovered, joined} = tokensFor(src, 'o: { inner');
  const plain = hovered === undefined ? false : joined === expandedTypeString(ts, hovered, checker, false, 0);
  return plain && joined === '{ inner: { x: number; }; tag: string; }';
}
// We want: a primitive to stay one linked token, because apparent members
// like the String methods exist but the header must keep the name. The real
// lib program is needed here, because the flood only appears with lib members.
function testPrimitiveHeaderStaysOneToken() {
  const src = `const greeting: string = "hi";`;
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf('greeting'), [{kind: 'text', text: ''}]);
  const tokens = hovered === undefined ? [] : headerTokens(ts, checker, hovered);
  return tokens.length === 1 && tokens[0].text === 'string' && tokens[0].link === 'type';
}
// We want: the viewed interface to expand into its members, because a
// single Todo token points at the screen itself and the guard renders it
// dead, while member tokens all lead somewhere.
function testRootNamedTypeExpandsMembers() {
  const src = `interface Todo { title: string; completed: boolean; }\nconst todo: Todo = { title: "Clean room", completed: false };`;
  const {tokens, joined} = tokensFor(src, 'todo: Todo', true);
  const title = tokens.find((token) => token.text === 'title');
  const shape = tokens.find((token) => token.text === 'string');
  return joined === '{\n  title: string;\n  completed: boolean;\n}' && title !== undefined && title.link === 'property' && title.symbol !== undefined && shape !== undefined && shape.link === 'type';
}
// We want: a nested named type to stay one token, because expanding every
// level would flood the line and recursion would never end.
function testNestedNamedTypeStaysSingle() {
  const src = `interface User { name: string; }\ninterface Order { user: User; }\nconst order: Order = { user: { name: "ann" } };`;
  const {tokens, joined} = tokensFor(src, 'order: Order');
  return joined === 'Order' && tokens.length === 1 && tokens[0].link === 'type';
}
// We want: a recursive interface to expand exactly once, because the nested
// self reference must stay a single token instead of recursing forever.
function testRootRecursiveTypeStaysFinite() {
  const src = `interface A { self: A; }\ndeclare const a: A;`;
  const {tokens, joined} = tokensFor(src, 'a: A', true);
  const self = tokens.find((token) => token.text === 'self');
  const nested = tokens.find((token) => token.text === 'A');
  return joined === '{\n  self: A;\n}' && self !== undefined && self.link === 'property' && nested !== undefined && nested.link === 'type';
}
// We want: a nested object to stay inline inside the multiline root,
// because only the viewed level earns vertical space.
function testRootNestedObjectStaysInline() {
  const src = `const o: { inner: { x: number; }; tag: string } = { inner: { x: 1 }, tag: "a" };`;
  const {joined} = tokensFor(src, 'o: { inner', true);
  return joined === '{\n  inner: { x: number; };\n  tag: string;\n}';
}
// We want: a reference to a tuple alias to bracket its elements, because
// the Tuple flag lives on the target while the reference itself only
// carries Reference, and without unwrapping the header dumps every array
// member as plain text.
function testTupleReferenceHeaderBracketsElements() {
  const src = `type Double<Value> = [Value, Value];\ndeclare const d: Double<string>;`;
  const {joined} = renderedFor(src, 'd: Double<string>');
  return joined === '[string, string]';
}
// We want: a readonly tuple to keep its prefix, its labels and its
// optional marker, because the flags live on the target while the reference
// only carries Reference, and `readonly [string, number]` would claim a
// required second element the type does not have.
function testReadonlyTupleHeaderKeepsPrefix() {
  const src = `type RoPair = readonly [name: string, age?: number];\ndeclare const pair: RoPair;`;
  const {joined} = renderedFor(src, 'pair: RoPair');
  return joined === 'readonly [name: string, age?: number]';
}
// We want: the header to spell every shape exactly as TypeScript prints
// it, because each dropped modifier changes the type: optional and readonly
// members, labeled, optional and rest tuple elements, call plus construct
// signatures, generic functions, methods, optional and rest parameters,
// postfix precedence and the union order and collapses all used to differ.
// Strict mode is on, so optional positions carry TypeScript's own
// `| undefined`.
function testHeaderMatchesTypeScriptOnEveryShape() {
  const shapes = [
    '{a?: number, readonly b: string}',
    '[a: 1, b?: 2, ...rest: 3[]]',
    '{[key: string]: number}',
    '{(x: number): string; new (): Date}',
    '<T>(value: T) => T',
    '{method(): void}',
    '(a?: number, ...rest: string[]) => void',
    '(string | number)[]',
    '(() => void) | 1',
    '[1, 2?]',
    'readonly [x: string]',
    '<T extends string>(value: T) => T',
    'new () => Date',
    '{m(a: string): number; m(a: number): string}',
    '(boolean | 1)[]',
    'boolean[]',
    'Color | 1',
    'Color.Red | null',
    'string | null | undefined',
    'Readonly<{a: 1, b?: 2}>',
  ];
  const declarations = shapes.map((shape, index) => {
    return 'type Shape' + index + ' = ' + shape + ';\ndeclare const value' + index + ': Shape' + index + ';';
  });
  const src = 'enum Color {\n  Red,\n  Green,\n}\n' + declarations.join('\n');
  const {ts, checker, sourceFile} = specProgram(src);
  const variables = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.Variable);
  const flags = ts.TypeFormatFlags.InTypeAlias | ts.TypeFormatFlags.NoTruncation;
  const mismatches = shapes.filter((shape, index) => {
    const symbol = variables.find((candidate) => candidate.name === 'value' + index);
    const type = checker.getTypeOfSymbol(symbol);
    const tokens = headerTokens(ts, checker, type);
    const ours = tokens.map((token) => token.text).join('');
    const theirs = checker.typeToString(type, undefined, flags);
    if (ours !== theirs) {
      console.warn('header differs from TypeScript for ' + shape + ': ' + ours + ' vs ' + theirs);
      return true;
    }
    return false;
  });
  return mismatches.length === 0;
}
// We want: modifiers to stay plain text around a still linked member name,
// because clicking `b` in `readonly b?: string` must dig the property while
// `readonly` and `?` lead nowhere.
function testModifiedMemberNameStaysLinked() {
  const src = `type Lit = {readonly b?: string};
  declare const lit: Lit;`;
  const {tokens} = tokensFor(src, 'lit: Lit');
  const name = tokens.find((token) => token.text === 'b');
  const modifier = tokens.find((token) => token.text === 'readonly ');
  return (
    name !== undefined &&
    name.link === 'property' &&
    name.symbol !== undefined &&
    name.symbol.name === 'b' &&
    modifier !== undefined &&
    modifier.link === undefined
  );
}
const tests = [
  testHeaderMatchesTypeScriptOnEveryShape,
  testModifiedMemberNameStaysLinked,
  testObjectHeaderLinksEveryName,
  testRootNamedTypeExpandsMembers,
  testNestedNamedTypeStaysSingle,
  testRootRecursiveTypeStaysFinite,
  testRootNestedObjectStaysInline,
  testNamedTypeStaysOneToken,
  testUnionHeaderMatchesFlatRenderer,
  testBooleanHeaderStaysOneToken,
  testFunctionHeaderLinksReturnType,
  testFunctionHeaderNestsWholeAndParts,
  testFunctionHeaderLinksParameterTypes,
  testOverloadedFunctionHeaderBreaksSignatures,
  testSelfReferentialFunctionHeaderTerminates,
  testMutualFunctionCycleTerminates,
  testViewedMethodHeaderLinksReturnType,
  testNestedMethodHeaderBreaksIntoParts,
  testNestedHeaderMatchesFlatRenderer,
  testPrimitiveHeaderStaysOneToken,
  testTupleReferenceHeaderBracketsElements,
  testReadonlyTupleHeaderKeepsPrefix,
];
export {tests};
