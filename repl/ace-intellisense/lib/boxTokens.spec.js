import {boxTokens} from './boxTokens.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {genericTargetInfo} from './genericTargetInfo.js';
import {specProgram} from '../spec-program.js';
const shapes = `interface Todo { title: string; }\ninterface Box<Value> { value: Value; }\ndeclare function demo<T extends Todo, K extends keyof T, U extends "a" | "b", V extends T[], W extends () => void, B extends Box<string>>(input: T): void;`;
function demoParts() {
  const {ts, checker, sourceFile} = specProgram(shapes);
  const demo = sourceFile === undefined ? undefined : sourceFile.statements.find((statement) => ts.isFunctionDeclaration(statement) && statement.name !== undefined && statement.name.getText() === 'demo');
  const func = demo === undefined || ts.isFunctionDeclaration(demo) === false ? undefined : demo;
  /** @type {Array<import('typescript').TypeParameterDeclaration>} */
  const params = func === undefined || func.typeParameters === undefined ? [] : [...func.typeParameters];
  const symbols = params.map((param) => checker.getSymbolAtLocation(param.name));
  const nodes = params.map((param) => param.constraint);
  return {ts, checker, symbols, nodes};
}
function pickParts() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, sourceFile} = specProgram(src);
  if (sourceFile === undefined) {
    return {ts, checker, decl: undefined, symbols: []};
  }
  const reference = typeReferenceAtName(ts, sourceFile, src.indexOf('Pick<Todo') + 2);
  const resolved = reference === undefined ? undefined : checker.getTypeFromTypeNode(reference);
  const info = resolved === undefined ? undefined : genericTargetInfo(ts, resolved, checker);
  const holder = info === undefined ? undefined : info.symbol;
  const declarations = holder === undefined ? undefined : holder.getDeclarations();
  const decl = declarations === undefined ? undefined : declarations[0];
  const symbols = info === undefined ? [] : info.params.map((param) => param.symbol);
  return {ts, checker, decl, symbols};
}
/** @import {BoxToken} from './boxTokens.js'; */
function interfaceParts() {
  const src = `interface Todo { title: string; completed: boolean; }\nconst todo: Todo = { title: "a", completed: false };`;
  const {ts, checker, sourceFile} = specProgram(src);
  const decl = sourceFile === undefined ? undefined : sourceFile.statements.find((statement) => ts.isInterfaceDeclaration(statement) && statement.name.getText() === 'Todo');
  const iface = decl === undefined || ts.isInterfaceDeclaration(decl) === false ? undefined : decl;
  return {ts, checker, iface};
}
// We want: an interface preview to link its member types, because the
// declaration area boxes every shape while names stay plain.
function testInterfacePreviewLinksMemberTypes() {
  const {ts, checker, iface} = interfaceParts();
  if (iface === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, iface, []);
  const flat = flattened(tokens);
  const title = findBox(tokens, 'title');
  const shape = findBox(tokens, 'string');
  return flat === iface.getText() && title !== undefined && title.type === undefined && shape !== undefined && shape.type !== undefined;
}
/** @param {Array<BoxToken>} tokens @returns {string} */
function flattened(tokens) {
  return tokens.map((token) => {
    if (token.parts === undefined) {
      return token.text;
    }
    return flattened(token.parts);
  }).join('');
}
/** @param {Array<BoxToken>} tokens @param {string} text @returns {BoxToken|undefined} */
function findBox(tokens, text) {
  for (const token of tokens) {
    if (token.text === text) {
      return token;
    }
    if (token.parts !== undefined) {
      const nested = findBox(token.parts, text);
      if (nested !== undefined) {
        return nested;
      }
    }
  }
  return undefined;
}
/** @param {Array<BoxToken>} tokens @returns {Array<BoxToken>} */
function paramLinks(tokens) {
  /** @type {Array<{text: string}>} */
  const found = [];
  tokens.forEach((token) => {
    if (token.param !== undefined) {
      found.push(token);
    }
    if (token.parts !== undefined) {
      paramLinks(token.parts).forEach((nested) => {
        found.push(nested);
      });
    }
  });
  return found;
}
// We want: `keyof T` to nest its boxes, because clicking the whole digs
// the key union while clicking `T` alone digs the bound argument.
function testKeyofNestsWholeAndPart() {
  const {ts, checker, symbols, nodes} = demoParts();
  if (nodes[1] === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, nodes[1], symbols);
  const whole = tokens.length === 1 ? tokens[0] : undefined;
  const inner = whole === undefined || whole.parts === undefined ? undefined : whole.parts.find((part) => part.text === 'T');
  return whole !== undefined && whole.text === 'keyof T' && whole.type !== undefined && inner !== undefined && inner.param === 0;
}
// We want: a bare name to box its resolved shape, because `Todo` digs the
// interface while keeping the declaration handle for the preview.
function testBareNameBoxesResolvedShape() {
  const {ts, checker, symbols, nodes} = demoParts();
  if (nodes[0] === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, nodes[0], symbols);
  const whole = tokens.length === 1 ? tokens[0] : undefined;
  const inner = whole === undefined || whole.parts === undefined ? undefined : whole.parts[0];
  return whole !== undefined && whole.text === 'Todo' && whole.type !== undefined && checker.typeToString(whole.type) === 'Todo' && whole.symbol !== undefined && whole.symbol.name === 'Todo' && inner !== undefined && inner.text === 'Todo' && inner.type !== undefined;
}
// We want: an alias name to link its declared union, because `y` inside
// `type z = y | 4` must dig the written member instead of staying plain.
function testAliasNameLinksDeclaredUnion() {
  const src = `type x = 1 | 2;\ntype y = x | 3;\ntype z = y | 4;\nconst seen: z = 4;`;
  const {ts, checker, sourceFile} = specProgram(src);
  const aliasDecl = sourceFile === undefined ? undefined : sourceFile.statements.find((statement) => ts.isTypeAliasDeclaration(statement) && statement.name.getText() === 'z');
  const union = aliasDecl === undefined || ts.isTypeAliasDeclaration(aliasDecl) === false ? undefined : aliasDecl.type;
  if (union === undefined || ts.isUnionTypeNode(union) === false) {
    return false;
  }
  const tokens = boxTokens(ts, checker, union, []);
  const name = findBox(tokens, 'y');
  return tokens.map((token) => token.text).join('') === 'y | 4' && name !== undefined && name.type !== undefined && checker.typeToString(name.type) === 'y';
}
// We want: a generic reference to nest every level, because `Box` digs
// the instantiation while `string` alone digs the primitives.
function testReferenceNestsEveryLevel() {
  const {ts, checker, symbols, nodes} = demoParts();
  if (nodes[5] === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, nodes[5], symbols);
  const whole = tokens.length === 1 ? tokens[0] : undefined;
  const inner = whole === undefined || whole.parts === undefined ? undefined : findBox(whole.parts, 'string');
  return whole !== undefined && whole.text === 'Box<string>' && whole.type !== undefined && inner !== undefined && inner.type !== undefined && inner.parts === undefined;
}
// We want: a signature constraint to nest its return, because the whole
// digs the signature while `void` alone digs the primitive.
function testExoticConstraintResolvesToOneLink() {
  const {ts, checker, symbols, nodes} = demoParts();
  if (nodes[4] === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, nodes[4], symbols);
  const whole = tokens.length === 1 ? tokens[0] : undefined;
  const inner = whole === undefined || whole.parts === undefined ? undefined : whole.parts.find((part) => part.text === 'void');
  return whole !== undefined && whole.text === '() => void' && whole.type !== undefined && inner !== undefined && inner.type !== undefined;
}
// We want: a declaration preview to lose no text, because every gap stays
// plain while every parameter occurrence links its bound argument.
function testDeclarationLosesNoText() {
  const {ts, checker, decl, symbols} = pickParts();
  if (decl === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, decl, symbols);
  const links = paramLinks(tokens);
  const name = findBox(tokens, 'Pick');
  return flattened(tokens) === decl.getText() && links.length > 1 && links.every((link) => link.text === 'T' || link.text === 'K') && name !== undefined && name.param === undefined && name.type === undefined;
}
// We want: the preview `keyof T` to nest too, because the declaration
// shows the same constraint the inputs box.
function testPreviewKeyofNests() {
  const {ts, checker, decl, symbols} = pickParts();
  if (decl === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, decl, symbols);
  const whole = findBox(tokens, 'keyof T');
  const inner = whole === undefined || whole.parts === undefined ? undefined : whole.parts.find((part) => part.text === 'T');
  return whole !== undefined && whole.type !== undefined && inner !== undefined && inner.param === 0;
}
// We want: long previews to cap at the kept lines, because library
// declarations flood the sidebar past eight lines.
function testPreviewCapsLongPreviews() {
  const {ts, checker, decl, symbols} = pickParts();
  if (decl === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, decl, symbols, 2);
  const joined = flattened(tokens);
  return joined.split('\n').length <= 2 && decl.getText().startsWith(joined);
}
const tests = [
  testKeyofNestsWholeAndPart,
  testBareNameBoxesResolvedShape,
  testAliasNameLinksDeclaredUnion,
  testReferenceNestsEveryLevel,
  testExoticConstraintResolvesToOneLink,
  testInterfacePreviewLinksMemberTypes,
  testDeclarationLosesNoText,
  testPreviewKeyofNests,
  testPreviewCapsLongPreviews,
  testReferenceBoxCarriesWrittenNode,
  testPlainBoxCarriesNoNode,
];
export {tests};
// We want: a reference box to carry its written node, because the click
// recovers written arguments the evaluated type already spread away.
function testReferenceBoxCarriesWrittenNode() {
  const src = `type PartialTodo = Partial<Todo>;\ninterface Todo { title: string; }`;
  const {ts, checker, sourceFile} = specProgram(src);
  const decl = sourceFile === undefined ? undefined : sourceFile.statements.find((statement) => ts.isTypeAliasDeclaration(statement) && statement.name.getText() === 'PartialTodo');
  if (decl === undefined || ts.isTypeAliasDeclaration(decl) === false) {
    return false;
  }
  const tokens = boxTokens(ts, checker, decl, []);
  const whole = tokens.find((token) => token.text === 'Partial<Todo>');
  return whole !== undefined && whole.node !== undefined && ts.isTypeReferenceNode(whole.node) && whole.node.getText() === 'Partial<Todo>';
}
// We want: a plain box to carry no node, because only references spell
// arguments worth recovering.
function testPlainBoxCarriesNoNode() {
  const {ts, checker, iface} = interfaceParts();
  if (iface === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, iface, []);
  const shape = findBox(tokens, 'string');
  return shape !== undefined && shape.type !== undefined && shape.node === undefined;
}
