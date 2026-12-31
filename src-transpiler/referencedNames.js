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
/** Child keys that hold types, even below ordinary JavaScript nodes. */
const typeKeys = new Set([
  'typeAnnotation',
  'typeParameters',
  'typeArguments',
  'superTypeParameters',
  'returnType',
  'implements',
]);
/** Child keys that are spelled as identifiers but only name something. */
const nameKeys = new Set([
  'MemberExpression.property',
  'OptionalMemberExpression.property',
  'ObjectProperty.key',
  'ObjectMethod.key',
  'ClassMethod.key',
  'ClassProperty.key',
]);
/** Child keys that never refer to a binding. */
const labelKeys = new Set([
  'LabeledStatement.label',
  'BreakStatement.label',
  'ContinueStatement.label',
  'ExportSpecifier.exported',
  'TSEnumMember.id',
  'TSModuleDeclaration.id',
  'MetaProperty.meta',
  'MetaProperty.property',
  'TSImportType.qualifier',
]);
/**
 * Names declared directly by the statements of a block.
 * @param {Record<string, any>[]} statements - Statement nodes.
 * @returns {string[]} The declared names.
 */
const declaredIn = (statements) => statements.flatMap((statement) => {
  const node = statement.declaration ?? statement;
  if (node.type === 'VariableDeclaration') {
    return node.declarations.flatMap(
      (/** @type {Record<string, any>} */ {id}) => bindingNames(id),
    );
  }
  return node.id ? bindingNames(node.id) : [];
});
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
    const exportsType = node.exportKind === 'type' && !node.declaration;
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
    /** @type {string[]} */
    const own = [];
    if (node.params) {
      own.push(...node.params.flatMap(bindingNames));
    }
    if (type === 'FunctionExpression' || type === 'ClassExpression') {
      own.push(...bindingNames(node.id));
    }
    if (type === 'BlockStatement' || type === 'TSModuleBlock') {
      own.push(...declaredIn(node.body));
    } else if (type === 'CatchClause') {
      own.push(...bindingNames(node.param));
    } else if (type === 'TSEnumDeclaration') {
      for (const {id} of node.members) {
        own.push(id.name ?? id.value);
      }
    } else if (node.init?.type === 'VariableDeclaration') {
      own.push(...declaredIn([node.init]));
    } else if (node.left?.type === 'VariableDeclaration') {
      own.push(...declaredIn([node.left]));
    }
    const inner = own.length && !inType ? new Set([...hidden, ...own]) : hidden;
    for (const key of VISITOR_KEYS[type] ?? []) {
      const at = `${type}.${key}`;
      if (labelKeys.has(at) || (nameKeys.has(at) && !node.computed)) {
        continue;
      }
      const children = Array.isArray(node[key]) ? node[key] : [node[key]];
      for (const child of children) {
        if (child?.type) {
          visit(child, inner, inType || exportsType || typeKeys.has(key));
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
