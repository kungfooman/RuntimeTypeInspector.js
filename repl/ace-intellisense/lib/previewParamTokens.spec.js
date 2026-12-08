import {previewParamTokens} from './previewParamTokens.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {genericTargetInfo} from './genericTargetInfo.js';
import {specProgram} from '../spec-program.js';
function pickParts() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, sourceFile} = specProgram(src);
  const reference = typeReferenceAtName(ts, sourceFile, src.indexOf('Pick<Todo') + 2);
  const resolved = reference === undefined ? undefined : checker.getTypeFromTypeNode(reference);
  const info = resolved === undefined ? undefined : genericTargetInfo(ts, resolved, checker);
  const holder = info === undefined ? undefined : info.symbol;
  const declarations = holder === undefined ? undefined : holder.getDeclarations();
  const decl = declarations === undefined ? undefined : declarations[0];
  const symbols = info === undefined ? [] : info.params.map((param) => param.symbol);
  return {ts, checker, decl, symbols, full: decl === undefined ? '' : decl.getText()};
}
// We want: every parameter occurrence to link its argument, because the
// preview must dig where it points instead of showing one dead string. The
// real lib program is needed here, because Pick itself lives there.
function testPreviewLinksEveryParam() {
  const {ts, checker, decl, symbols, full} = pickParts();
  if (decl === undefined) {
    return false;
  }
  const tokens = previewParamTokens(ts, checker, decl, symbols);
  const joined = tokens.map((token) => token.text).join('');
  const tee = tokens.filter((token) => token.text === 'T' && token.param === 0);
  const kay = tokens.filter((token) => token.text === 'K' && token.param === 1);
  return joined === full && tee.length > 1 && kay.length > 1;
}
// We want: foreign names to stay plain, because `Pick`, `keyof` and the
// mapped `P` bind nothing the sidebar tracks and must not pretend to dig.
function testPreviewLeavesForeignNamesPlain() {
  const {ts, checker, decl, symbols} = pickParts();
  if (decl === undefined) {
    return false;
  }
  const tokens = previewParamTokens(ts, checker, decl, symbols);
  const linked = tokens.filter((token) => token.param !== undefined);
  const plain = tokens.filter((token) => token.param === undefined).map((token) => token.text).join('');
  return linked.every((token) => token.text === 'T' || token.text === 'K') && plain.includes('Pick') && plain.includes('[P]');
}
// We want: long previews to cap at the kept lines, because library
// declarations flood the sidebar past eight lines.
function testPreviewCapsLongPreviews() {
  const {ts, checker, decl, symbols, full} = pickParts();
  if (decl === undefined) {
    return false;
  }
  const tokens = previewParamTokens(ts, checker, decl, symbols, 2);
  const joined = tokens.map((token) => token.text).join('');
  return joined.split('\n').length <= 2 && full.startsWith(joined);
}
const tests = [
  testPreviewLinksEveryParam,
  testPreviewLeavesForeignNamesPlain,
  testPreviewCapsLongPreviews,
];
export {tests};
