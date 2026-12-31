import {VISITOR_KEYS} from '@babel/types';
/** Declarations that JSDoc spells as `@typedef`. */
const typeDeclarations = new Set([
  'TSInterfaceDeclaration',
  'TSTypeAliasDeclaration',
  'TSEnumDeclaration',
]);
/**
 * Renames the types declared in a namespace to their full name, in the
 * declarations and wherever the namespace mentions them. A `@typedef`
 * inside the function that a namespace becomes would be invisible outside, so
 * they are printed in front of it, where only the full name is unambiguous.
 * @param {Record<string, any>} node - Babel `TSModuleDeclaration` node.
 * @param {string} [outer] - Full name of the enclosing namespace.
 * @example
 * const [node] = parse('namespace A { type B = 1; let c: B; }').program.body;
 * qualifyNamespaceTypes(node);
 * node.body.body[0].typedefName; // 'A.B'
 */
function qualifyNamespaceTypes(node, outer) {
  const prefix = outer ? `${outer}.${node.id.name}` : node.id.name;
  if (node.body.type === 'TSModuleDeclaration') {
    qualifyNamespaceTypes(node.body, prefix);
    return;
  }
  /** @type {Set<string>} */
  const names = new Set();
  const nested = [];
  for (const statement of node.body.body) {
    const declaration = statement.declaration ?? statement;
    if (typeDeclarations.has(declaration.type)) {
      names.add(declaration.id.name);
      declaration.typedefName = `${prefix}.${declaration.id.name}`;
    } else if (declaration.type === 'TSModuleDeclaration' && !declaration.declare) {
      nested.push(declaration);
    }
  }
  nested.forEach((inner) => qualifyNamespaceTypes(inner, prefix));
  /**
   * @param {any} child - Node to walk.
   * @param {Set<string>} visible - The names that still mean the namespace's types.
   */
  const visit = (child, visible) => {
    /** @type {Record<string, any>[]} */
    const parameters = child.typeParameters?.params ?? [];
    const own = parameters.map((parameter) => parameter.name?.name ?? parameter.name);
    if (own.some((name) => visible.has(name))) {
      visible = new Set([...visible].filter((name) => !own.includes(name)));
    }
    if (child.type === 'TSTypeReference' || child.type === 'TSExpressionWithTypeArguments') {
      let leftmost = child.typeName ?? child.expression;
      while (leftmost.type === 'TSQualifiedName') {
        leftmost = leftmost.left;
      }
      if (visible.has(leftmost.name)) {
        leftmost.name = `${prefix}.${leftmost.name}`;
      }
    }
    for (const key of VISITOR_KEYS[child.type] ?? []) {
      for (const inner of [child[key]].flat()) {
        if (inner?.type) {
          visit(inner, visible);
        }
      }
    }
  };
  if (names.size) {
    visit(node.body, names);
  }
}
export {qualifyNamespaceTypes};
