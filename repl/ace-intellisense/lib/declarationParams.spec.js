import {specProgram, specService} from '../spec-program.js';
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
// We want: a JSDoc constraint to reach the entry like a TypeScript one,
// because JSDoc hangs `{string}` on the template tag instead of the
// parameter node, and reading only the node drops it, leaving the input
// unconstrained and the header unlinked.
function testDeclarationParamsReadsJsdocConstraint() {
  const src = `/**
   * @template {string} Item - The capped item
   * @template Value - The free value
   * @typedef {[Item, Value]} Capped
   */
  const keep = 1;`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = symbols.find((candidate) => candidate.name === 'Capped');
  const declaration = symbol === undefined ? undefined : symbol.getDeclarations()[0];
  const nodes = declaration === undefined ? [] : ts.getEffectiveTypeParameterDeclarations(declaration);
  const params = declarationParams(ts, checker, nodes);
  const inputs = params.map((param) => {
    return param.constraint === undefined ? 'bare' : checker.typeToString(param.constraint);
  });
  const [item] = params;
  return (
    JSON.stringify(inputs) === JSON.stringify(['string', 'bare']) &&
    item.constraintNode !== undefined &&
    item.constraintNode.getText() === 'string'
  );
}
export const tests = [
  testDeclarationParamsReadsJsdocConstraint,
  testDeclarationParamsReadsNamesAndConstraints,
  testDeclarationParamsKeepsConstraintNode,
  testDeclarationParamsEmptyStaysEmpty,
];
