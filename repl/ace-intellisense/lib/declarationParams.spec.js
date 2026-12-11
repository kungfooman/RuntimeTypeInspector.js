import {specProgram} from '../spec-program.js';
import {declarationParams} from './declarationParams.js';
function paramsFor(src, name) {
  const {ts, checker, sourceFile} = specProgram(src);
  const decl = sourceFile.statements.find((statement) => {
    return ts.isTypeAliasDeclaration(statement) && statement.name.getText() === name;
  });
  const nodes = decl === undefined || decl.typeParameters === undefined ? [] : decl.typeParameters;
  return {checker, params: declarationParams(ts, checker, nodes)};
}
// We want: one entry per parameter with its constraint, because every view
// spells the same names and handles from the same declaration list.
function testDeclarationParamsReadsNamesAndConstraints() {
  const {checker, params} = paramsFor(`type Capped<Item extends string, Value> = [Item, Value];`, 'Capped');
  const names = params.map((param) => param.name);
  const inputs = params.map((param) => {
    return param.constraint === undefined ? 'bare' : checker.typeToString(param.constraint);
  });
  const handles = params.map((param) => param.symbol?.name);
  return (
    JSON.stringify(names) === JSON.stringify(['Item', 'Value']) &&
    JSON.stringify(inputs) === JSON.stringify(['string', 'bare']) &&
    JSON.stringify(handles) === JSON.stringify(['Item', 'Value'])
  );
}
// We want: the constraint syntax to travel with the entry, because the
// Inputs section boxes the written node while the header links its type.
function testDeclarationParamsKeepsConstraintNode() {
  const {params} = paramsFor(`type Capped<Item extends string> = [Item];`, 'Capped');
  const [item] = params;
  return item !== undefined && item.constraintNode !== undefined && item.constraintNode.getText() === 'string';
}
// We want: an empty list to stay empty, because holders without parameters
// never reach this helper with anything to read.
function testDeclarationParamsEmptyStaysEmpty() {
  const {params} = paramsFor(`type Plain = number;`, 'Plain');
  return params.length === 0;
}
export const tests = [
  testDeclarationParamsReadsNamesAndConstraints,
  testDeclarationParamsKeepsConstraintNode,
  testDeclarationParamsEmptyStaysEmpty,
];
