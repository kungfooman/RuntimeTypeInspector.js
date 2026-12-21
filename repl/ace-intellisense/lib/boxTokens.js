/**
 * @typedef {object} BoxToken
 * @property {string} text - The rendered text.
 * @property {number} [param] - The parameter index when bound to a tracked input.
 * @property {import('typescript').Type} [type] - The dig target, when the box names a type.
 * @property {import('typescript').Symbol} [symbol] - The handle, when the box names a type.
 * @property {number} [side] - The union or intersection member index, when the box is a formula side.
 * @property {import('typescript').TypeReferenceNode} [node] - The written reference, when the box spells one.
 * @property {import('typescript').TypeNode} [written] - The written type node behind every type box.
 * @property {Array<BoxToken>} [parts] - The nested boxes, when the box contains clickable parts.
 */
/**
 * Splits syntax into nested clickable boxes, because `K extends keyof T`
 * should box every part instead of linking one flat string: tracked
 * parameters link their bound argument, named interfaces and plain aliases
 * link their declaration, every other type node links its resolved shape
 * while its parts stay clickable inside it and reference boxes keep the
 * written node so the click recovers arguments the evaluated type already
 * spread away, and keywords with punctuation stay plain text. Clicking `keyof T` digs the key union while clicking `T`
 * alone digs the bound argument, so a box never hides what it contains. Symbol identity decides the parameter links, never name
 * matching, so shadowing cannot lie, and long declarations still cap.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Node} root - The syntax to box.
 * @param {Array<import('typescript').Symbol|undefined>} symbols - One handle per parameter.
 * @param {number} [maxLines] - The kept preview lines, uncapped when missing.
 * @returns {Array<BoxToken>} One token per top level box.
 * @example
 * boxTokens(ts, checker, constraintNode, [tSymbol, kSymbol]); // returns nested boxes
 */
import {typedefTypeParameters} from './typedefTypeParameters.js';
export function boxTokens(ts, checker, root, symbols, maxLines) {
  const full = root.getText();
  const base = root.getStart();
  /** @param {import('typescript').Node} parent */
  const boxChildren = (parent) => {
    /** @type {Array<BoxToken>} */
    const tokens = [];
    let cursor = parent.getStart();
    ts.forEachChild(parent, (child) => {
      if (child.getStart() > cursor) {
        tokens.push({text: full.slice(cursor - base, child.getStart() - base)});
      }
      box(child).forEach((token) => {
        tokens.push(token);
      });
      cursor = child.end;
    });
    if (parent.end > cursor) {
      tokens.push({text: full.slice(cursor - base, parent.end - base)});
    }
    return tokens;
  };
  /** @param {import('typescript').Node} node */
  const box = (node) => {
    if (ts.isIdentifier(node)) {
      const found = checker.getSymbolAtLocation(node);
      if (found !== undefined && symbols.indexOf(found) !== -1) {
        return [{text: node.getText(), param: symbols.indexOf(found), symbol: found}];
      }
      if (found !== undefined) {
        const declarations = found.getDeclarations();
        const named = declarations === undefined ? undefined : declarations.find((decl) => {
          return (
            ts.isInterfaceDeclaration(decl) ||
            ts.isClassDeclaration(decl) ||
            ts.isEnumDeclaration(decl)
          );
        });
        const plain = declarations === undefined ? undefined : declarations.find((decl) => {
          const params = typedefTypeParameters(ts, decl);
          return params !== undefined && params.length === 0;
        });
        const target = named !== undefined ? named : plain;
        if (target !== undefined) {
          try {
            const declared = checker.getDeclaredTypeOfSymbol(found);
            return [{text: node.getText(), type: declared, symbol: found}];
          } catch {
            return [{text: node.getText()}];
          }
        }
      }
      return [{text: node.getText()}];
    }
    if (ts.isTypeNode(node)) {
      let whole;
      try {
        whole = checker.getTypeFromTypeNode(node);
      } catch {
        whole = undefined;
      }
      if (whole !== undefined && whole.isTypeParameter() === true) {
        return boxChildren(node);
      }
      const kids = boxChildren(node);
      let symbol;
      let reference;
      if (ts.isTypeReferenceNode(node)) {
        reference = node;
        if (ts.isIdentifier(node.typeName)) {
          symbol = checker.getSymbolAtLocation(node.typeName);
        } else {
          symbol = undefined;
        }
      } else {
        reference = undefined;
        symbol = undefined;
      }
      const single = kids.length === 1 ? kids[0] : undefined;
      let covered = false;
      if (single !== undefined && single.param === undefined && single.type === undefined) {
        if (single.parts === undefined && single.text === node.getText()) {
          covered = true;
        }
      }
      if (covered) {
        if (whole === undefined) {
          return kids;
        }
        return [{text: node.getText(), type: whole, symbol, node: reference, written: node}];
      }
      if (whole === undefined) {
        return kids;
      }
      const text = node.getText();
      return [{text, type: whole, symbol, parts: kids, node: reference, written: node}];
    }
    return boxChildren(node);
  };
  /** @param {Array<BoxToken>} list */
  const cap = (list) => {
    /** @type {Array<BoxToken>} */
    const shown = [];
    for (const token of list) {
      if (state.over) {
        break;
      }
      if (token.parts === undefined) {
        const parts = token.text.split('\n');
        let text = '';
        for (let index = 0; index < parts.length; index++) {
          if (index > 0) {
            state.lines += 1;
            if (maxLines !== undefined && state.lines > maxLines) {
              state.over = true;
              break;
            }
            text += '\n';
          }
          text += parts[index];
        }
        if (text !== '') {
          shown.push({...token, text});
        }
      } else {
        const kids = cap(token.parts);
        const joined = kids.map((kid) => kid.text).join('');
        if (joined !== '') {
          shown.push({...token, text: joined, parts: kids});
        }
      }
    }
    return shown;
  };
  const state = {lines: 1, over: false};
  return cap(box(root));
}
