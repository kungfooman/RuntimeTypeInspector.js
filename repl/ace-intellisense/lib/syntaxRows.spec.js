import {syntaxRows} from './syntaxRows.js';
import {boxTokens} from './boxTokens.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {genericTargetInfo} from './genericTargetInfo.js';
import {specProgram} from '../spec-program.js';
function pickWhole() {
  const src = `interface Todo { title: string; description: string; completed: boolean; }\ntype TodoPreview = Pick<Todo, "title" | "completed">;\nconst todo: TodoPreview = { title: "Clean room", completed: false };`;
  const {ts, checker, sourceFile} = specProgram(src);
  if (sourceFile === undefined) {
    return undefined;
  }
  const reference = typeReferenceAtName(ts, sourceFile, src.indexOf('Pick<Todo') + 2);
  const resolved = reference === undefined ? undefined : checker.getTypeFromTypeNode(reference);
  const info = resolved === undefined ? undefined : genericTargetInfo(ts, resolved, checker);
  if (info === undefined || reference === undefined || reference.typeArguments === undefined) {
    return undefined;
  }
  const holder = info.symbol;
  const declarations = holder === undefined ? undefined : holder.getDeclarations();
  const decl = declarations === undefined ? undefined : declarations[0];
  if (decl === undefined) {
    return undefined;
  }
  const symbols = info.params.map((param) => param.symbol);
  const tokens = boxTokens(ts, checker, decl, symbols);
  const mapped = findWhole(tokens);
  const generic = {
    params: info.params.map((param) => {
      return {name: param.name, symbol: param.symbol};
    }),
    args: reference.typeArguments.map((arg) => arg.getText()),
    argTypes: info.argTypes,
  };
  return {ts, checker, mapped, generic};
}
/** @import {BoxToken} from './boxTokens.js'; */
/** @param {Array<BoxToken>} tokens @returns {BoxToken|undefined} */
function findWhole(tokens) {
  for (const token of tokens) {
    if (token.parts !== undefined && token.text.includes('[P in K]')) {
      return token;
    }
    if (token.parts !== undefined) {
      const nested = findWhole(token.parts);
      if (nested !== undefined) {
        return nested;
      }
    }
  }
  return undefined;
}
// We want: a mapped body to row its fruitful parts, because the resolved
// type shows nothing while `K` and `T[P]` each dig somewhere.
function testMappedWholeRowsFruitfulParts() {
  const whole = pickWhole();
  if (whole === undefined || whole.mapped === undefined) {
    return false;
  }
  const rows = syntaxRows(whole.mapped, whole.generic);
  const key = rows.find((row) => row.label.startsWith('K ='));
  const indexed = rows.find((row) => row.label === 'T[P]');
  return rows.length === 2 && key !== undefined && key.type !== undefined && whole.checker.typeToString(key.type) === '"title" | "completed"' && indexed !== undefined && indexed.type !== undefined && indexed.parts !== undefined;
}
// We want: a bare name to row nothing, because its only part is itself
// and the resolved view already shows everything.
function testBareNameRowsNothing() {
  const src = `interface Todo { title: string; }\ntype Alias = Todo;`;
  const {ts, checker, sourceFile} = specProgram(src);
  const alias = sourceFile === undefined ? undefined : sourceFile.statements.find((statement) => ts.isTypeAliasDeclaration(statement) && statement.name.getText() === 'Alias');
  const target = alias === undefined || ts.isTypeAliasDeclaration(alias) === false ? undefined : alias.type;
  if (target === undefined) {
    return false;
  }
  const tokens = boxTokens(ts, checker, target, []);
  const whole = tokens.length === 1 ? tokens[0] : undefined;
  return whole !== undefined && whole.type !== undefined && syntaxRows(whole, undefined).length === 0;
}
// We want: a missing generic to skip parameters, because an unbound `K`
// has no argument to dig while typed parts still do.
function testMissingGenericSkipsParameters() {
  const whole = pickWhole();
  if (whole === undefined || whole.mapped === undefined) {
    return false;
  }
  const rows = syntaxRows(whole.mapped, undefined);
  return rows.length === 1 && rows[0].label === 'T[P]';
}
const tests = [
  testMappedWholeRowsFruitfulParts,
  testBareNameRowsNothing,
  testMissingGenericSkipsParameters,
];
export {tests};
