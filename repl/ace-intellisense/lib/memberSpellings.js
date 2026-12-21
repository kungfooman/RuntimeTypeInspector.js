/**
 * @typedef {object} MemberSpelling
 * @property {boolean} readonly - The member carries the readonly modifier.
 * @property {boolean} optional - The member is optional (`name?:`).
 * @property {boolean} method - The member is spelled as a method (`name(): R`).
 */
/**
 * Reads how TypeScript spells each member of an object type, because the
 * modifiers live in places a header cannot see from the member types alone:
 * `Readonly<Todo>` marks every member readonly with no declaration saying
 * so, and only the checker's own type node carries that. Anonymous, mapped
 * and literal objects come back from `typeToTypeNode` as a type literal
 * whose member nodes hold the modifiers, question tokens and method shape.
 * Named interfaces and classes come back as a reference instead, so there
 * the member declarations themselves answer.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Type} type - The object type.
 * @returns {Map<string, MemberSpelling>} The spelling per member name.
 * @example
 * // input: type Lit = {a?: number, readonly b: string, m(): void};
 * memberSpellings(ts, checker, litType).get('a'); // returns {readonly: false, optional: true, method: false}
 */
export function memberSpellings(ts, checker, type) {
  /** @type {Map<string, MemberSpelling>} */
  const spellings = new Map();
  const flags = ts.NodeBuilderFlags.InTypeAlias | ts.NodeBuilderFlags.NoTruncation;
  const node = checker.typeToTypeNode(type, undefined, flags);
  if (node !== undefined && ts.isTypeLiteralNode(node)) {
    node.members.forEach((member) => {
      const named = member.name !== undefined && (
        ts.isIdentifier(member.name) ||
        ts.isStringLiteral(member.name)
      );
      if (!named) {
        return;
      }
      const modifiers = ts.canHaveModifiers(member) ? ts.getModifiers(member) ?? [] : [];
      spellings.set(member.name.text, {
        readonly: modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.ReadonlyKeyword),
        optional: member.questionToken !== undefined,
        method: ts.isMethodSignature(member),
      });
    });
    return spellings;
  }
  type.getProperties().forEach((property) => {
    const declaration = property.valueDeclaration;
    const modifierFlags = declaration === undefined ? 0 : ts.getCombinedModifierFlags(declaration);
    const method = declaration !== undefined && (
      ts.isMethodSignature(declaration) ||
      ts.isMethodDeclaration(declaration)
    );
    spellings.set(property.name, {
      readonly: (modifierFlags & ts.ModifierFlags.Readonly) !== 0,
      optional: (property.flags & ts.SymbolFlags.Optional) !== 0,
      method,
    });
  });
  return spellings;
}
