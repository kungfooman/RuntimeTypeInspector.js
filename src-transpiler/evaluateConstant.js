/**
 * Evaluates the constant expressions TypeScript allows in enum members.
 * @param {Record<string, any>} node - Babel expression node.
 * @param {(node: Record<string, any>) => number|string|undefined} lookup - Value of a name or
 * member access, `undefined` when it is not known.
 * @returns {number|string|undefined} The value, `undefined` when it is not constant.
 * @example
 * const {expression} = parse('1 << 3 | A').program.body[0];
 * evaluateConstant(expression, () => 1); // 9
 */
function evaluateConstant(node, lookup) {
  switch (node.type) {
    case 'NumericLiteral':
    case 'StringLiteral':
      return node.value;
    case 'ParenthesizedExpression':
      return evaluateConstant(node.expression, lookup);
    case 'TemplateLiteral': {
      let text = node.quasis[0].value.cooked;
      for (let i = 0; i < node.expressions.length; i++) {
        const value = evaluateConstant(node.expressions[i], lookup);
        if (value === undefined) {
          return undefined;
        }
        text += value + node.quasis[i + 1].value.cooked;
      }
      return text;
    }
    case 'UnaryExpression': {
      const value = evaluateConstant(node.argument, lookup);
      if (typeof value !== 'number') {
        return undefined;
      }
      switch (node.operator) {
        case '-': return -value;
        case '+': return value;
        case '~': return ~value;
        default: return undefined;
      }
    }
    case 'BinaryExpression': {
      const left = evaluateConstant(node.left, lookup);
      const right = evaluateConstant(node.right, lookup);
      if (left === undefined || right === undefined) {
        return undefined;
      }
      if (typeof left === 'string' || typeof right === 'string') {
        return node.operator === '+' ? `${left}${right}` : undefined;
      }
      switch (node.operator) {
        case '|': return left | right;
        case '&': return left & right;
        case '^': return left ^ right;
        case '<<': return left << right;
        case '>>': return left >> right;
        case '>>>': return left >>> right;
        case '+': return left + right;
        case '-': return left - right;
        case '*': return left * right;
        case '/': return left / right;
        case '%': return left % right;
        case '**': return left ** right;
        default: return undefined;
      }
    }
    default:
      return lookup(node);
  }
}
export {evaluateConstant};
