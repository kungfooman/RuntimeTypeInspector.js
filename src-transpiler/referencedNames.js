import {VISITOR_KEYS} from '@babel/types';
import {bindingNames} from './bindingNames.js';
/** TypeScript nodes that contain code besides types. */
const valueWrappers = new Set([
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TSTypeAssertion',
  'TSInstantiationExpression',
  'TSParameterProperty',
  'TSEnumDeclaration',
  'TSEnumMember',
  'TSModuleDeclaration',
  'TSModuleBlock',
  'TSExportAssignment',
]);
/** Child keys that are spelled as identifiers but refer to no binding, unless they are computed. */
const nameKeys = new Set([
  'MemberExpression.property',
  'OptionalMemberExpression.property',
  'ObjectProperty.key',
  'ObjectMethod.key',
  'ClassMethod.key',
  'ClassProperty.key',
  'LabeledStatement.label',
  'BreakStatement.label',
  'ContinueStatement.label',
  'ExportSpecifier.exported',
  'MetaProperty.property',
  'TSImportType.qualifier',
]);
/**
 * Finds out which names a TypeScript program uses as values and which as
 * types. An import that only appears in types has no runtime counterpart,
 * so importing it from the converted file would fail.
 * Names that a function or block declares itself do not count, because
 * they hide the import.
 * @param {Record<string, any>} program - Babel `Program` node, parsed as TypeScript.
 * @returns {{values: Set<string>, types: Set<string>}} The referenced names.
 * @example
 * const {program} = parse('import {A, B} from "x"; const c: A = B;');
 * const {values, types} = referencedNames(program);
 * values.has('B') && types.has('A') && !values.has('A'); // true
 */
function referencedNames(program) {
  /** @type {Set<string>} */
  const values = new Set();
  /** @type {Set<string>} */
  const types = new Set();
  /**
   * @param {any} node - Node to walk.
   * @param {Set<string>} hidden - Names declared by an enclosing scope.
   * @param {boolean} inType - Whether the node belongs to a type.
   */
  const visit = (node, hidden, inType) => {
    const {type} = node;
    if (type === 'ImportDeclaration' || node.declare) {
      return;
    }
    if (type === 'ExportNamedDeclaration' && node.source) {
      return;
    }
    if (type.startsWith('TS') && !valueWrappers.has(type)) {
      inType = true;
    }
    if (type === 'Identifier' || type === 'JSXIdentifier') {
      if (inType) {
        types.add(node.name);
      } else if (!hidden.has(node.name)) {
        values.add(node.name);
      }
    }
    const loopHeads = [node.init, node.left].filter((head) => head?.type === 'VariableDeclaration');
    const own = [
      node.id,
      node.param,
      ...node.params ?? [],
      ...node.members ?? [],
      ...Array.isArray(node.body) ? node.body : [],
      ...loopHeads,
    ].flatMap(bindingNames);
    const inner = own.length ? new Set([...hidden, ...own]) : hidden;
    for (const key of VISITOR_KEYS[type]) {
      if (nameKeys.has(`${type}.${key}`) && !node.computed) {
        continue;
      }
      for (const child of [node[key]].flat()) {
        if (child) {
          visit(child, inner, inType || node.exportKind === 'type');
        }
      }
    }
  };
  visit(program, new Set(), false);
  return {
    values,
    types,
  };
}
export {referencedNames};
