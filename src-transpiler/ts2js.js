import {parse                } from '@babel/parser';
import {VISITOR_KEYS         } from '@babel/types';
import {Stringifier          } from './Stringifier.js';
import {bindingNames         } from './bindingNames.js';
import {collectOverloads     } from './collectOverloads.js';
import {dropAmbient          } from './dropAmbient.js';
import {enumEntries          } from './enumEntries.js';
import {enumTypeLines        } from './enumTypeLines.js';
import {heritageEntryToJSDoc } from './heritageEntryToJSDoc.js';
import {isTypeOnlyStatement  } from './isTypeOnlyStatement.js';
import {memberKeyName        } from './memberKeyName.js';
import {mergeInterfaces      } from './mergeInterfaces.js';
import {nodeIsFunctionLike   } from './nodeIsFunctionLike.js';
import {qualifyNamespaceTypes} from './qualifyNamespaceTypes.js';
import {referencedNames      } from './referencedNames.js';
/** @typedef {import('@babel/types').Node & Record<string, any>} Node */
/**
 * Converts a Babel-TS type AST node into a JSDoc compatible type string,
 * e.g. `number`, `string[]`, `Map<string, number>` or `{a: number, b?: string}`.
 *
 * The produced strings are valid TypeScript types as well, so they can be fed
 * back into `expandType`/`parseJSDoc` of this very project.
 * @param {Node} node - The Babel-TS type node.
 * @returns {string} The JSDoc-compatible type string.
 */
function tsTypeToJSDoc(node) {
  if (!node) {
    return 'any';
  }
  switch (node.type) {
    case 'TSAnyKeyword': return 'any';
    case 'TSBigIntKeyword': return 'bigint';
    case 'TSBooleanKeyword': return 'boolean';
    case 'TSNeverKeyword': return 'never';
    case 'TSNullKeyword': return 'null';
    case 'TSNumberKeyword': return 'number';
    case 'TSObjectKeyword': return 'object';
    case 'TSStringKeyword': return 'string';
    case 'TSSymbolKeyword': return 'symbol';
    case 'TSUndefinedKeyword': return 'undefined';
    case 'TSUnknownKeyword': return 'unknown';
    case 'TSVoidKeyword': return 'void';
    case 'TSThisType': return 'this';
    case 'TSIntrinsicKeyword': return 'intrinsic';
    case 'TSParenthesizedType':
      return '(' + tsTypeToJSDoc(node.typeAnnotation) + ')';
    case 'TSLiteralType':
      return literalToJSDoc(node.literal);
    case 'TSArrayType':
      return tsTypeToJSDoc(node.elementType) + '[]';
    case 'TSTupleType':
      return '[' + node.elementTypes.map(tsTypeToJSDoc).join(', ') + ']';
    case 'TSUnionType':
      return node.types.map(tsTypeToJSDoc).join('|');
    case 'TSIntersectionType':
      return node.types.map(tsTypeToJSDoc).join('&');
    case 'TSOptionalType':
      return tsTypeToJSDoc(node.typeAnnotation) + '?';
    case 'TSRestType': {
      const inner = node.typeAnnotation;
      if (inner?.type === 'TSNamedTupleMember') {
        return `...${tupleLabelName(inner.label)}: ${tsTypeToJSDoc(inner.elementType)}`;
      }
      return '...' + tsTypeToJSDoc(inner);
    }
    case 'TSNamedTupleMember': {
      const label = tupleLabelName(node.label);
      const inner = tsTypeToJSDoc(node.elementType);
      if (!label) {
        return inner + (node.optional ? '?' : '');
      }
      return label + (node.optional ? '?' : '') + ': ' + inner;
    }
    case 'TSTypeReference': {
      const name = tsTypeToJSDoc(node.typeName);
      const params = node.typeParameters?.params;
      if (params?.length) {
        return `${name}<${params.map(tsTypeToJSDoc).join(', ')}>`;
      }
      return name;
    }
    case 'TSQualifiedName':
      return `${tsTypeToJSDoc(node.left)}.${tsTypeToJSDoc(node.right)}`;
    case 'TSExpressionWithTypeArguments':
      return heritageEntryToJSDoc(node, tsTypeToJSDoc);
    case 'Identifier':
      return node.name;
    case 'TSTypeAnnotation':
      return tsTypeToJSDoc(node.typeAnnotation);
    case 'TSTypeQuery':
      return 'typeof ' + tsTypeToJSDoc(node.exprName);
    case 'TSTypeOperator':
      return node.operator + ' ' + tsTypeToJSDoc(node.typeAnnotation);
    case 'TSIndexedAccessType':
      return tsTypeToJSDoc(node.objectType) + '[' + tsTypeToJSDoc(node.indexType) + ']';
    case 'TSTypeLiteral':
      return membersToJSDoc(node.members);
    case 'TSInferType': {
      const {name, constraint} = node.typeParameter;
      return `infer ${name}${constraint ? ` extends ${tsTypeToJSDoc(constraint)}` : ''}`;
    }
    case 'StringLiteral':
    case 'NumericLiteral':
      return literalToJSDoc(node);
    case 'TSIndexSignature': {
      const {parameters, typeAnnotation} = node;
      const first = parameters[0];
      const pname = first?.name ?? 'key';
      const pad = parameters.length ? `${tsTypeToJSDoc(first.typeAnnotation)}` : 'any';
      return `[${pname}: ${pad}]: ${tsTypeToJSDoc(typeAnnotation.typeAnnotation)}`;
    }
    case 'TSFunctionType':
      return functionSignatureToJSDoc(node);
    case 'TSConstructorType':
      return `${node.abstract ? 'abstract ' : ''}new ${functionSignatureToJSDoc(node)}`;
    case 'TSCallSignatureDeclaration':
      return functionSignatureToJSDoc(node);
    case 'TSConstructSignatureDeclaration':
      return `new ${functionSignatureToJSDoc(node)}`;
    case 'TSTypePredicate': {
      const asserts = node.asserts ? 'asserts ' : '';
      const is = node.typeAnnotation ? ` is ${tsTypeToJSDoc(node.typeAnnotation)}` : '';
      return `${asserts}${tsTypeToJSDoc(node.parameterName)}${is}`;
    }
    case 'TSImportType': {
      const {argument, qualifier} = node;
      const typeArguments = node.typeArguments ?? node.typeParameters;
      const isString = argument.type === 'StringLiteral';
      const source = isString ? `'${jsImportSource(argument)}'` : tsTypeToJSDoc(argument);
      let out = 'import(' + source + ')';
      if (qualifier) {
        out += '.' + tsTypeToJSDoc(qualifier);
      }
      if (typeArguments?.params?.length) {
        out += '<' + typeArguments.params.map(tsTypeToJSDoc).join(', ') + '>';
      }
      return out;
    }
    case 'TSMappedType': {
      const {typeParameter, typeAnnotation, nameType} = node;
      const rawName = typeParameter?.name;
      const name = typeof rawName === 'string' ? rawName : tsTypeToJSDoc(rawName);
      const bound = typeParameter?.constraint ? tsTypeToJSDoc(typeParameter.constraint) : '';
      const constraint = bound ? ' in ' + bound : '';
      const remap = nameType ? ' as ' + tsTypeToJSDoc(nameType) : '';
      let optional = '';
      if (node.optional) {
        // Either `true` or the sign of `-?` and `+?`.
        optional = node.optional === true ? '?' : `${node.optional}?`;
      }
      const readonly = node.readonly === '-' ? '-readonly ' : node.readonly === '+' ? '+readonly ' : node.readonly ? 'readonly ' : '';
      const value = typeAnnotation ? tsTypeToJSDoc(typeAnnotation) : 'any';
      return `{ ${readonly}[${name}${constraint}${remap}]${optional}: ${value} }`;
    }
    case 'TSConditionalType': {
      const check = tsTypeToJSDoc(node.checkType);
      const base = tsTypeToJSDoc(node.extendsType);
      const yes = tsTypeToJSDoc(node.trueType);
      const no = tsTypeToJSDoc(node.falseType);
      return `${check} extends ${base} ? ${yes} : ${no}`;
    }
    case 'TSTemplateLiteralType':
      return templateLiteralToJSDoc(node);
    case 'TemplateLiteral':
      return templateLiteralToJSDoc({
        quasis: node.quasis,
        types: node.expressions,
      });
    default:
      console.warn('ts2js> tsTypeToJSDoc unhandled type', node.type, node);
      return 'any';
  }
}
/**
 * Reads a named-tuple label which Babel spells as an identifier node or a
 * raw string, so `[first: string]` keeps its label through the conversion.
 * @param {*} label - The label node.
 * @returns {string} The label or an empty string.
 */
function tupleLabelName(label) {
  if (typeof label === 'string') {
    return label;
  }
  return label?.name ?? '';
}
/**
 * Converts a literal type node to its JSDoc representation.
 * @param {Node} literal - The literal node.
 * @returns {string} The JSDoc type string.
 */
function literalToJSDoc(literal) {
  if (literal.type === 'UnaryExpression') {
    return literal.operator + tsTypeToJSDoc(literal.argument);
  }
  const isString = literal.type === 'StringLiteral';
  const isNumber = literal.type === 'NumericLiteral';
  const isBoolean = literal.type === 'BooleanLiteral';
  if (isString || isNumber || isBoolean) {
    // `*/` would end the comment that the type is printed into.
    return (literal.extra?.raw ?? String(literal.value)).replaceAll('*/', '*\\/');
  }
  if (literal.type === 'BigIntLiteral') {
    return literal.extra?.raw ?? literal.value;
  }
  return tsTypeToJSDoc(literal);
}
/**
 * Converts the members of an interface or type literal into a JSDoc type,
 * e.g. `{a: number, b?: string}`. Call and construct signatures become
 * function types next to the object, `((a: number) => void) & {b: string}`.
 * @param {Node[]} members - The members.
 * @returns {string} The JSDoc type string.
 */
function membersToJSDoc(members) {
  const callables = [];
  /** @type {string[]} */
  const properties = [];
  for (const member of members) {
    const {type} = member;
    if (type === 'TSCallSignatureDeclaration' || type === 'TSConstructSignatureDeclaration') {
      callables.push(tsTypeToJSDoc(member));
    } else if (type === 'TSIndexSignature') {
      const readonly = member.readonly ? 'readonly ' : '';
      properties.push(readonly + tsTypeToJSDoc(member));
    }
  }
  const described = describeMembers(members);
  properties.unshift(...described.map(({key, optional, readonly, type}) => (
    `${readonly ? 'readonly ' : ''}${key}${optional ? '?' : ''}: ${type}`
  )));
  const object = `{${properties.join(', ')}}`;
  if (!callables.length) {
    return object;
  }
  if (callables.length === 1 && !properties.length) {
    return callables[0];
  }
  const parts = callables.map((callable) => `(${callable})`);
  if (properties.length) {
    parts.push(object);
  }
  return parts.join(' & ');
}
/**
 * @typedef {object} DescribedMember
 * @property {string} key - The key, quoted when it is not a plain name.
 * @property {boolean} optional - Whether the member may be missing.
 * @property {boolean} readonly - Whether the member is readonly.
 * @property {string} type - The JSDoc type string.
 */
/**
 * Describes the named members of an interface or type literal. Methods
 * become properties that hold a function, and overloads of one method
 * a single property.
 * @param {Node[]} members - The members.
 * @returns {DescribedMember[]} The described members in source order.
 */
function describeMembers(members) {
  /** @type {Map<string, DescribedMember & {signatures: string[]}>} */
  const described = new Map();
  for (const member of members) {
    const {kind, optional} = member;
    const isProperty = member.type === 'TSPropertySignature';
    if (!isProperty && member.type !== 'TSMethodSignature') {
      continue;
    }
    let key = memberKeyName(member.key, tsTypeToJSDoc);
    if (member.computed) {
      key = `[${memberExpressionToJSDoc(member.key)}]`;
    } else if (!/^[\w$]+$/.test(key)) {
      key = JSON.stringify(key);
    }
    const annotation = member.typeAnnotation?.typeAnnotation;
    let type = annotation ? tsTypeToJSDoc(annotation) : 'any';
    if (kind === 'set') {
      const [parameter] = member.parameters;
      const parameterType = parameter.typeAnnotation?.typeAnnotation;
      type = parameterType ? tsTypeToJSDoc(parameterType) : 'any';
    } else if (kind === 'method') {
      type = functionSignatureToJSDoc(member);
    }
    const earlier = described.get(key);
    if (!earlier) {
      described.set(key, {
        key,
        optional: Boolean(optional),
        readonly: Boolean(member.readonly) || kind === 'get',
        type,
        signatures: [type],
      });
    } else if (kind === 'method') {
      earlier.signatures.push(type);
      earlier.type = earlier.signatures.map((signature) => `(${signature})`).join(' & ');
    } else {
      // The other half of a getter and setter pair.
      earlier.readonly = false;
    }
  }
  return [...described.values()];
}
/**
 * Spells a computed key like `Symbol.iterator`.
 * @param {Node} node - An identifier or member access.
 * @returns {string} The source.
 */
function memberExpressionToJSDoc(node) {
  if (node.type === 'MemberExpression') {
    return `${memberExpressionToJSDoc(node.object)}.${memberExpressionToJSDoc(node.property)}`;
  }
  return tsTypeToJSDoc(node);
}
/**
 * @param {Node} node - A function-like type node (`TSFunctionType`, `TSCallSignatureDeclaration`, ...).
 * @returns {string} The `(a: A) => R` style JSDoc type string.
 */
function functionSignatureToJSDoc(node) {
  const params = node.parameters.map((param, index) => {
    const isRest = param.type === 'RestElement';
    const target = isRest ? param.argument : param;
    const name = target.type === 'Identifier' ? target.name : `param${index}`;
    const annotation = param.typeAnnotation?.typeAnnotation;
    const type = annotation ? tsTypeToJSDoc(annotation) : 'any';
    return `${isRest ? '...' : ''}${name}${param.optional ? '?' : ''}: ${type}`;
  });
  const retType = node.typeAnnotation ? tsTypeToJSDoc(node.typeAnnotation.typeAnnotation) : 'any';
  return `${typeParametersToJSDoc(node)}(${params.join(', ')}) => ${retType}`;
}
/**
 * @param {Node} node - The node carrying `typeParameters`.
 * @returns {string} The type parameters, as in `<T extends string>`, or an empty string.
 */
function typeParametersToJSDoc(node) {
  const params = node.typeParameters?.params;
  if (!params?.length) {
    return '';
  }
  const spelled = params.map((param) => {
    const constraint = param.constraint ? ` extends ${tsTypeToJSDoc(param.constraint)}` : '';
    const preset = param.default ? ` = ${tsTypeToJSDoc(param.default)}` : '';
    return `${param.name}${constraint}${preset}`;
  });
  return `<${spelled.join(', ')}>`;
}
/**
 * @param {Node} node - The `TSTemplateLiteralType` node.
 * @returns {string} The template literal type as string.
 */
function templateLiteralToJSDoc(node) {
  const {quasis, types} = node;
  let out = '`';
  for (let i = 0; i < quasis.length; i++) {
    out += quasis[i].value.raw;
    if (types[i]) {
      out += '${' + tsTypeToJSDoc(types[i]) + '}';
    }
  }
  return out + '`';
}
/**
 * Extracts param information and produces a `@param` JSDoc line,
 * or nothing when nothing can be said about the parameter.
 * @param {Node} param - The parameter node.
 * @param {number} index - The index of the parameter.
 * @param {boolean} [overload] - Whether the line belongs to an `@overload` tag.
 * @returns {string|undefined} The `@param` line.
 */
function paramToJSDoc(param, index, overload = false) {
  if (param.type === 'TSParameterProperty') {
    param = param.parameter;
  }
  let type;
  let name;
  let optional = false;
  let rest = false;
  let defaultText;
  const typeAnnotationOf = (value) => value?.typeAnnotation?.typeAnnotation;
  if (param.type === 'Identifier') {
    ({name, optional} = param);
    type = typeAnnotationOf(param);
  } else if (param.type === 'AssignmentPattern') {
    optional = true;
    const {left, right} = param;
    if (left.type === 'Identifier') {
      name = left.name;
      type = typeAnnotationOf(left);
    } else {
      name = 'param' + index;
      if (left.id?.type === 'Identifier') {
        name = left.id.name;
      }
      type = typeAnnotationOf(left);
    }
    const isString = right?.type === 'StringLiteral';
    const isNumber = right?.type === 'NumericLiteral';
    const isBoolean = right?.type === 'BooleanLiteral';
    if (isString || isNumber || isBoolean) {
      defaultText = right.extra?.raw ?? String(right.value);
    }
    if (!type) {
      type = inferTypeFromDefault(right);
    }
  } else if (param.type === 'RestElement') {
    rest = true;
    const {argument} = param;
    if (argument.type === 'Identifier') {
      name = argument.name;
      type = typeAnnotationOf(param);
    } else {
      type = typeAnnotationOf(param);
      name = 'param' + index;
    }
  } else {
    // ObjectPattern / ArrayPattern
    name = 'param' + index;
    type = typeAnnotationOf(param);
  }
  let nameStr = name || ('param' + index);
  if (optional) {
    nameStr = '[' + nameStr + (defaultText !== undefined ? ' = ' + defaultText : '') + ']';
  }
  if (!type) {
    return `@param {any} ${nameStr}`;
  }
  const restType = overload ? wholeRestType : restElementType;
  const typeStr = rest ? '...' + restType(type) : tsTypeToJSDoc(type);
  return `@param {${typeStr}} ${nameStr}`;
}
/**
 * Spells the element type of a rest parameter, since `@param {...string} rest`
 * leaves out the array that TypeScript writes as `...rest: string[]`.
 * @param {Node} node - The type node of the whole array.
 * @returns {string} The element type.
 */
function restElementType(node) {
  if (node.type === 'TSTypeOperator' && node.operator === 'readonly') {
    return restElementType(node.typeAnnotation);
  }
  if (node.type === 'TSArrayType') {
    return tsTypeToJSDoc(node.elementType);
  }
  const [argument] = node.typeParameters?.params ?? [];
  if (argument && /^(Readonly)?Array$/.test(node.typeName?.name)) {
    return tsTypeToJSDoc(argument);
  }
  if (node.type === 'TSAnyKeyword') {
    return 'any';
  }
  const type = tsTypeToJSDoc(node);
  return node.type === 'TSTypeReference' ? `${type}[number]` : `(${type})[number]`;
}
/**
 * Spells the type of a rest parameter in an `@overload` tag. TypeScript reads
 * `{...string[]}` there as the type of the whole array, while `{...string}`
 * accepts only a single argument.
 * @param {Node} node - The type node of the whole array.
 * @returns {string} The array type.
 */
function wholeRestType(node) {
  if (node.type === 'TSTypeOperator' && node.operator === 'readonly') {
    return wholeRestType(node.typeAnnotation);
  }
  const type = tsTypeToJSDoc(node);
  return /^[\w$.]+(<[^<>]*>)?(\[\])*$/.test(type) ? type : `(${type})`;
}
/**
 * Infers a JSDoc type from a default value literal.
 * @param {Node} node - The default value node.
 * @returns {import('@babel/types').Node|undefined} A primitive keyword node or `undefined`.
 */
function inferTypeFromDefault(node) {
  let keyword;
  switch (node?.type) {
    case 'StringLiteral': keyword = 'TSStringKeyword'; break;
    case 'NumericLiteral': keyword = 'TSNumberKeyword'; break;
    case 'BooleanLiteral': keyword = 'TSBooleanKeyword'; break;
    case 'NullLiteral': keyword = 'TSNullKeyword'; break;
    case 'ArrayExpression': keyword = 'TSArrayType'; break;
    default: return undefined;
  }
  return {
    type: keyword,
  };
}
/**
 * Finds the type of a variable or property. Without an annotation the type
 * arguments of `new Map<string, number>()` tell it, which JavaScript cannot
 * write at the call itself.
 * @param {Node|undefined} annotation - The type annotation, if there is one.
 * @param {Node|null|undefined} value - The initial value.
 * @returns {string|undefined} The JSDoc type string.
 */
function declaredType(annotation, value) {
  if (annotation) {
    return tsTypeToJSDoc(annotation);
  }
  const params = value?.type === 'NewExpression' && value.typeParameters?.params;
  if (!params) {
    return undefined;
  }
  return `${memberExpressionToJSDoc(value.callee)}<${params.map(tsTypeToJSDoc).join(', ')}>`;
}
/**
 * TypeScript spells the type of `this` as a fake first parameter.
 * @param {Node} node - The function-like node.
 * @returns {Node|undefined} The `this` parameter, if there is one.
 */
function thisParameter(node) {
  const [first] = node.params;
  return first?.type === 'Identifier' && first.name === 'this' ? first : undefined;
}
/**
 * @param {Node} node - The function-like node.
 * @returns {boolean} True if any parameter carries a type annotation.
 */
function hasTypedParams(node) {
  return node.params.some(param => {
    if (param.type === 'TSParameterProperty') {
      param = param.parameter;
    }
    return (
      param.typeAnnotation ||
      param.left?.typeAnnotation ||
      param.argument?.typeAnnotation
    );
  });
}
/**
 * Returns the `@template` lines for a type-parameter list, if any:
 * `interface Box<T>` and `function f<T>()` both declare `T` the same
 * way, so both spell it as a bare `@template T`. A constraint rides in
 * braces instead (`<T extends Element>` becomes `@template {Element} T`),
 * so generic references can check arguments against it at instantiation,
 * and a default follows the name (`<T = string>` becomes `@template [T=string]`).
 * @param {Node} node - The node carrying `typeParameters`.
 * @returns {string[]} The `@template` lines, possibly empty.
 */
function templateLines(node) {
  const lines = [];
  if (node.typeParameters?.params) {
    for (const tp of node.typeParameters.params) {
      const name = tp.default ? `[${tp.name}=${tsTypeToJSDoc(tp.default)}]` : tp.name;
      if (tp.constraint) {
        lines.push(`@template {${tsTypeToJSDoc(tp.constraint)}} ${name}`);
      } else {
        lines.push(`@template ${name}`);
      }
    }
  }
  return lines;
}
/**
 * Returns the JSDoc lines for a function-like node.
 * @param {Node} node - The function-like node.
 * @param {boolean} [overload] - Whether the lines belong to an `@overload` tag.
 * @returns {string[]} The JSDoc lines (without `@param`/`@returns` separators).
 */
function jsdocLinesFromFunction(node, overload = false) {
  const lines = templateLines(node);
  const self = thisParameter(node);
  if (self) {
    node.params.shift();
    if (self.typeAnnotation) {
      lines.push(`@this {${tsTypeToJSDoc(self.typeAnnotation.typeAnnotation)}}`);
    }
  }
  if (node.kind !== 'get' && hasTypedParams(node)) {
    node.params.forEach((param, i) => lines.push(paramToJSDoc(param, i, overload)));
  }
  if (node.returnType?.typeAnnotation) {
    lines.push(`@returns {${tsTypeToJSDoc(node.returnType.typeAnnotation)}}`);
  }
  return lines;
}
/**
 * Returns the JSDoc lines for one overload signature.
 * @param {Node} node - The signature.
 * @returns {string[]} The JSDoc lines.
 */
function overloadLines(node) {
  const lines = jsdocLinesFromFunction(node, true);
  const at = lines.findIndex((line) => !line.startsWith('@template'));
  lines.splice(at === -1 ? lines.length : at, 0, '@overload');
  return lines;
}
/**
 * Returns the JSDoc lines for the modifiers of a class member.
 * @param {Node} node - The class member.
 * @returns {string[]} The JSDoc lines, possibly empty.
 */
function modifierLines(node) {
  const lines = [];
  if (node.accessibility === 'private' || node.accessibility === 'protected') {
    lines.push(`@${node.accessibility}`);
  }
  if (node.readonly) {
    lines.push('@readonly');
  }
  return lines;
}
/**
 * Injects `this.prop = prop;` statements for constructor parameter properties
 * (`constructor(public prop: number)`).
 * @param {import('@babel/types').ClassMethod|import('@babel/types').ClassPrivateMethod} node - The constructor node.
 */
function injectParameterProperties(node) {
  const body = node.body?.body;
  if (!Array.isArray(body)) {
    return;
  }
  const properties = node.params.filter(param => param.type === 'TSParameterProperty');
  /** @type {Node[]} */
  const assignments = [];
  for (const property of properties) {
    const {parameter} = property;
    if (parameter.type !== 'Identifier' && parameter.type !== 'AssignmentPattern') {
      console.warn('ts2js> unhandled parameter property', property);
      continue;
    }
    const target = parameter.type === 'AssignmentPattern' ? parameter.left : parameter;
    if (target.type !== 'Identifier') {
      console.warn('ts2js> unhandled parameter property target', property);
      continue;
    }
    const {name} = target;
    const alreadyAssigned = body.some(stmt => {
      if (stmt.type !== 'ExpressionStatement') {
        return false;
      }
      const expr = stmt.expression;
      return (
        expr.type === 'AssignmentExpression' &&
        expr.operator === '=' &&
        expr.left.type === 'MemberExpression' &&
        expr.left.object.type === 'ThisExpression' &&
        expr.left.property.type === 'Identifier' &&
        expr.left.property.name === name
      );
    });
    if (alreadyAssigned) {
      continue;
    }
    const rightNode = target;
    const assignment = {
      type: 'ExpressionStatement',
      expression: {
        type: 'AssignmentExpression',
        operator: '=',
        left: {
          type: 'MemberExpression',
          object: {
            type: 'ThisExpression',
          },
          property: {
            type: 'Identifier',
            name,
          },
          computed: false,
          optional: null,
        },
        right: rightNode,
      },
    };
    assignments.push(assignment);
  }
  // `this` does not exist in a derived class before `super(...)` returned.
  const superIndex = body.findIndex(({type, expression}) => (
    type === 'ExpressionStatement' &&
    expression.type === 'CallExpression' &&
    expression.callee.type === 'Super'
  ));
  body.splice(superIndex + 1, 0, ...assignments);
}
/**
 * A Stringifier subclass which strips TypeScript-only syntax while emitting the
 * JSDoc comments that were attached during the `annotate` pre-pass.
 */
class ToJS extends Stringifier {
  /**
   * Members of the enums printed so far, by enum name.
   * @type {Map<string, Map<string, number|string|undefined>>}
   */
  enums = new Map();
  /**
   * Names without a runtime value: imports of them become `@import` comments,
   * exports of them disappear.
   * @type {{imports: Set<string>, exports: Set<string>}}
   */
  typeOnlyNames = {
    imports: new Set(),
    exports: new Set(),
  };
  /**
   * Puts a JSDoc block on its own line when it documents a statement or a
   * class member, whatever column it had in the source.
   * @override
   * @param {import('@babel/types').Comment[]} leadingComments - The comments.
   * @returns {string} The printed comments.
   */
  leadingCommentsToSource(leadingComments) {
    const out = super.leadingCommentsToSource(leadingComments);
    const {type} = this.parents[this.parents.length - 1];
    if (/Statement$|Declaration$|^Class.*(Method|Property)$/.test(type)) {
      return out.replace(/\*\/ $/, '*/\n');
    }
    return out;
  }
  /**
   * Comments that were printed already. Babel lists a comment between two
   * statements with both of them.
   * @type {WeakSet<import('@babel/types').Comment>}
   */
  printedComments = new WeakSet();
  /**
   * @override
   * @param {import('@babel/types').Comment} comment - The comment.
   * @param {string} pos - Whether it is a leading or trailing comment.
   * @returns {string} The printed comment, empty the second time.
   */
  commentToSource(comment, pos) {
    if (this.printedComments.has(comment)) {
      return '';
    }
    this.printedComments.add(comment);
    return super.commentToSource(comment, pos);
  }
  /**
   * Prints the types that belong to a statement in front of it, outside of
   * a possible `export`.
   * @override
   * @param {Node} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  toSource(node) {
    const inner = node?.type === 'ExportNamedDeclaration' ? node.declaration : node;
    const isExported = this.parents[this.parents.length - 1]?.declaration === node;
    if (inner?.type === 'TSEnumDeclaration' && !inner.typedefName && !isExported) {
      return this.enumTypes(inner) + super.toSource(node);
    }
    // Nested namespaces have their types printed by the outermost one.
    const isNested = this.parents.some(({type}) => type === 'TSModuleDeclaration');
    if (inner?.type === 'TSModuleDeclaration' && !isExported && !isNested) {
      const types = this.namespaceTypes(namespaceStatements(inner));
      const code = isTypeOnlyStatement(inner) ? [] : [super.toSource(node)];
      return [...types, ...code].join('\n');
    }
    return super.toSource(node);
  }
  // --- Unwrap type-only expressions ---
  /**
   * Prints a cast in the way JSDoc spells it: a `type` comment in front of
   * the value, which has to be in parentheses.
   * @param {Node} node - The cast.
   * @returns {string} The source.
   */
  TSAsExpression(node) {
    const type = tsTypeToJSDoc(node.typeAnnotation);
    return `/** @type {${type}} */ (${this.toSource(node.expression)})`;
  }
  TSNonNullExpression(node) {
    return this.toSource(node.expression);
  }
  TSSatisfiesExpression(node) {
    const type = tsTypeToJSDoc(node.typeAnnotation);
    return `/** @satisfies {${type}} */ (${this.toSource(node.expression)})`;
  }
  TSTypeAssertion(node) {
    return this.TSAsExpression(node);
  }
  TSInstantiationExpression(node) {
    return this.toSource(node.expression);
  }
  TSParameterProperty(node) {
    return this.toSource(node.parameter);
  }
  TSExpressionWithTypeArguments(node) {
    return this.toSource(node.expression);
  }
  TSImportEqualsDeclaration(node) {
    if (node.moduleReference?.type !== 'TSExternalModuleReference') {
      return '';
    }
    const name = this.toSource(node.id);
    const raw = jsImportSource(node.moduleReference.expression);
    if (node.importKind === 'type') {
      return `/** @import * as ${name} from '${raw}' */`;
    }
    return `import * as ${name} from '${raw}';`;
  }
  TSExportAssignment() {
    return '';
  }
  TSUndefinedKeyword() {
    return '';
  }
  // --- Drop type-only declarations, but keep interfaces/aliases as @typedef ---
  /**
   * @param {import('@babel/types').TSInterfaceDeclaration} node - The Babel AST node.
   * @returns {string} A JSDoc typedef comment.
   */
  TSInterfaceDeclaration(node) {
    return this.typedefComment(node);
  }
  /**
   * @param {import('@babel/types').TSTypeAliasDeclaration} node - The Babel AST node.
   * @returns {string} A JSDoc typedef comment.
   */
  TSTypeAliasDeclaration(node) {
    return this.typedefComment(node);
  }
  /**
   * Drop ambient declarations, they have no runtime representation.
   * @returns {string} An empty string.
   */
  TSDeclareFunction() {
    return '';
  }
  /**
   * Drop ambient method signatures, they have no runtime representation.
   * @returns {string} An empty string.
   */
  TSDeclareMethod() {
    return '';
  }
  /**
   * Converts a namespace (`namespace X { ... }`) into the classic IIFE
   * pattern, exporting members via `X.member = member` assignments.
   * @param {Node} node - The namespace declaration.
   * @returns {string} The IIFE source.
   */
  TSModuleDeclaration(node) {
    const {spaces} = this;
    const {name} = node.id;
    const statements = namespaceStatements(node);
    if (isTypeOnlyStatement(node)) {
      return '';
    }
    // A member with the name of the namespace would hide the parameter.
    const taken = new Set(statements.flatMap((statement) => {
      const {id, declarations} = statement.declaration ?? statement;
      const ids = declarations?.map((declarator) => declarator.id) ?? [id];
      return ids.flatMap(bindingNames);
    }));
    let inner = name;
    while (taken.has(inner)) {
      inner += '_';
    }
    this.numSpaces++;
    const members = this.namespaceMembers(statements, inner);
    this.numSpaces--;
    if (node.extendsExisting) {
      return `${spaces}(function (${inner}) {\n${members}\n${spaces}})(${name});`;
    }
    let out = `${spaces}var ${name};\n`;
    out += `${spaces}(function (${inner}) {\n${members}\n`;
    out += `${spaces}})(${name} || (${name} = {}));`;
    return out;
  }
  /**
   * Renders the statements of a namespace body, followed by the assignments
   * that make its exported values visible outside.
   * @param {Node[]} statements - The statements of the namespace.
   * @param {string} name - The namespace identifier.
   * @returns {string} The body source (joinable lines).
   */
  namespaceMembers(statements, name) {
    const {spaces} = this;
    const lines = [];
    const assignments = [];
    for (const statement of statements) {
      const {type} = statement.declaration ?? statement;
      if (type === 'TSInterfaceDeclaration' || type === 'TSTypeAliasDeclaration') {
        continue;
      }
      if (statement.type !== 'ExportNamedDeclaration') {
        lines.push(this.toSource(statement).trimEnd());
        continue;
      }
      const {code, names} = this.namespaceExport(statement);
      if (code) {
        lines.push(code.trimEnd());
      }
      const {declaration} = statement;
      // A `let` can change later, inside or outside, so both share one binding.
      const isLive = declaration?.type === 'VariableDeclaration' && declaration.kind !== 'const';
      for (const member of names) {
        if (isLive) {
          assignments.push(`${spaces}Object.defineProperty(${name}, '${member}', {`);
          assignments.push(`${spaces}  get: () => ${member},`);
          assignments.push(`${spaces}  set: (value) => {`);
          assignments.push(`${spaces}    ${member} = value;`);
          assignments.push(`${spaces}  },`);
          assignments.push(`${spaces}  enumerable: true,`);
          assignments.push(`${spaces}});`);
        } else {
          assignments.push(`${spaces}${name}.${member} = ${member};`);
        }
      }
    }
    return lines.concat(assignments).join('\n');
  }
  /**
   * Renders an `export` statement inside a namespace: the declaration without
   * the `export` keyword and the list of exported value names.
   * @param {import('@babel/types').ExportNamedDeclaration} statement - The export statement.
   * @returns {{code: string, names: string[]}} The declaration source and exported names.
   */
  namespaceExport(statement) {
    const {declaration} = statement;
    if (!declaration) {
      return {
        code: '',
        names: [],
      };
    }
    let names = [];
    switch (declaration.type) {
      case 'ClassDeclaration':
      case 'FunctionDeclaration':
      case 'TSEnumDeclaration':
        if (declaration.id) {
          names = [declaration.id.name];
        }
        break;
      case 'VariableDeclaration':
        names = declaration.declarations.flatMap(declarator => bindingNames(declarator.id));
        break;
      case 'TSModuleDeclaration':
        if (!isTypeOnlyStatement(declaration)) {
          names = [declaration.id.name];
        }
        break;
      default:
        break;
    }
    return {
      code: this.toSource(declaration),
      names,
    };
  }
  /**
   * Converts `enum` into a plain `const` object. Unless it is a `const enum`,
   * its numbers also map back to their names, as in `Status[0]`.
   * @param {Node} node - The Babel AST node.
   * @returns {string} The object literal.
   */
  TSEnumDeclaration(node) {
    const {spaces} = this;
    const {name} = node.id;
    const known = this.enums.get(name) ?? new Map();
    this.enums.set(name, known);
    const members = enumEntries(node, known);
    const forward = [];
    const reverse = new Map();
    this.numSpaces++;
    const innerSpaces = this.spaces;
    for (const entry of members) {
      const {value, initializer} = entry;
      const member = entry.name;
      const key = /^[\w$]+$/.test(member) ? member : JSON.stringify(member);
      const source = initializer ? this.toSource(initializer) : JSON.stringify(value);
      forward.push(`${innerSpaces}${key}: ${source}`);
      if (typeof value === 'number') {
        const index = value < 0 ? `[${value}]` : value;
        // Of several names for one number the last one wins.
        reverse.set(value, `${innerSpaces}${index}: ${JSON.stringify(member)}`);
      } else if (value === undefined) {
        reverse.set(member, `${innerSpaces}[${source}]: ${JSON.stringify(member)}`);
      }
    }
    this.numSpaces--;
    const entries = node.const ? forward : [...forward, ...reverse.values()];
    const object = `{\n${entries.join(',\n')}\n${spaces}}`;
    if (node.extendsExisting) {
      return `${spaces}Object.assign(${name}, ${object});`;
    }
    return `${spaces}const ${name} = ${object};`;
  }
  /**
   * Prints the types of an enum in front of it, see `enumTypeLines`.
   * @param {Node} node - The enum.
   * @returns {string} The comment.
   */
  enumTypes(node) {
    const {name} = node.id;
    const entries = enumEntries(node, new Map(this.enums.get(name)));
    const lines = enumTypeLines(node.typedefName ?? name, entries, node.extendsExisting);
    return lines.length ? this.jsdocComment(lines) + '\n' : '';
  }
  /**
   * Prints the types that a namespace declares, including nested namespaces.
   * @param {Node[]} statements - The statements of the namespace.
   * @returns {string[]} The comments.
   */
  namespaceTypes(statements) {
    return statements.flatMap((statement) => {
      const node = statement.declaration ?? statement;
      if (node.type === 'TSEnumDeclaration') {
        return [this.enumTypes(node).trimEnd()];
      }
      if (node.type === 'TSModuleDeclaration' && !node.declare) {
        return this.namespaceTypes(namespaceStatements(node));
      }
      return node.typedefName ? [this.typedefComment(node)] : [];
    });
  }
  /**
   * Renders a typedef comment for interfaces/type aliases.
   * @param {Node} node - The declaration node.
   * @returns {string} The comment.
   */
  typedefComment(node) {
    const lines = this.typedefLines(node);
    return this.jsdocComment(lines);
  }
  /**
   * Builds `@typedef` JSDoc lines for a declaration node.
   * @param {Node} node - The declaration node.
   * @returns {string[]} The JSDoc lines.
   */
  typedefLines(node) {
    if (node.type === 'TSTypeAliasDeclaration') {
      const name = node.typedefName ?? node.id.name;
      return [...templateLines(node), `@typedef {${tsTypeToJSDoc(node.typeAnnotation)}} ${name}`];
    }
    const name = node.typedefName ?? node.id.name;
    const heritage = (node.extends ?? []).map((entry) => heritageEntryToJSDoc(
      entry,
      tsTypeToJSDoc,
    ));
    const members = node.body.body;
    const described = describeMembers(members);
    // Heritage rides as an intersection so `interface Child extends Base`
    // keeps every parent member: `Base & {own}` resolves lazily through the
    // existing intersection machinery (forward refs, generics, Partial in
    // heritage all work), while plain interfaces keep the flat
    // `@typedef {Object}` shape. `@property` only knows a name and a
    // type, so `readonly`, quoted keys and signatures need the braces.
    const isFlat = described.length === members.length &&
      described.every(({key, readonly}) => !readonly && /^[\w$]+$/.test(key));
    if (heritage.length || !isFlat) {
      const own = members.length ? [membersToJSDoc(members)] : [];
      const type = [...heritage, ...own].join(' & ');
      return [...templateLines(node), `@typedef {${type}} ${name}`];
    }
    const lines = [...templateLines(node), `@typedef {Object} ${name}`];
    for (const {key, optional, type} of described) {
      lines.push(`@property {${type}} ${optional ? `[${key}]` : key}`);
    }
    return lines;
  }
  /**
   * Builds a JSDoc comment block string with proper indentation.
   * @param {string[]} lines - The comment body lines (e.g. `@param {number} a`).
   * @returns {string} The comment string.
   */
  jsdocComment(lines) {
    const {spaces} = this;
    let out = spaces + '/**\n';
    for (const line of lines) {
      out += spaces + ' * ' + line + '\n';
    }
    out += spaces + ' */';
    return out;
  }
  /**
   * Converts type-only imports into `@import` JSDoc comments and keeps
   * the value imports of mixed imports (`import {Value, type AlsoType}`).
   * @override
   * @param {import('@babel/types').ImportDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ImportDeclaration(node) {
    const isType = _ => _.importKind === 'type' || this.typeOnlyNames.imports.has(_.local.name);
    const typeSpecifiers = node.specifiers.filter(isType);
    const valueSpecifiers = node.specifiers.filter(_ => !isType(_));
    const isTypeOnly = node.importKind === 'type';
    const fullyTypeOnly = isTypeOnly || (typeSpecifiers.length && valueSpecifiers.length === 0);
    if (fullyTypeOnly) {
      return importTypeToJSDoc(node.specifiers, node.source);
    }
    let out = '';
    if (typeSpecifiers.length) {
      out = importTypeToJSDoc(typeSpecifiers, node.source);
    }
    if (valueSpecifiers.length) {
      const valueImport = super.ImportDeclaration({
        ...node,
        importKind: 'value',
        specifiers: valueSpecifiers,
      });
      out = out ? out + '\n' + valueImport : valueImport;
    }
    return out;
  }
  /**
   * A default export of a type leaves only its typedef behind.
   * @override
   * @param {import('@babel/types').ExportDefaultDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ExportDefaultDeclaration(node) {
    const {declaration} = node;
    if (isTypeOnlyStatement(declaration)) {
      return this.toSource(declaration);
    }
    if (declaration.type === 'Identifier' && this.typeOnlyNames.exports.has(declaration.name)) {
      return '';
    }
    return super.ExportDefaultDeclaration(node);
  }
  /**
   * Strips type-only exports and converts type declarations into typedef comments.
   * @override
   * @param {import('@babel/types').ExportNamedDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ExportNamedDeclaration(node) {
    if (node.exportKind === 'type') {
      if (node.declaration) {
        return this.toSource(node.declaration);
      }
      return '';
    }
    if (node.declaration && isTypeOnlyStatement(node.declaration)) {
      return this.toSource(node.declaration);
    }
    if (node.declaration?.extendsExisting) {
      return this.toSource(node.declaration);
    }
    const isType = _ => _.exportKind === 'type' ||
      (!node.source && this.typeOnlyNames.exports.has(_.local.name));
    if (node.specifiers.some(isType)) {
      const specifiers = node.specifiers.filter(_ => !isType(_));
      if (specifiers.length === 0) {
        return '';
      }
      return super.ExportNamedDeclaration({
        ...node,
        specifiers,
      });
    }
    return super.ExportNamedDeclaration(node);
  }
  /**
   * Strips the `declare` modifier from variable declarations.
   * @override
   * @param {import('@babel/types').VariableDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  VariableDeclaration(node) {
    if (node.declare) {
      return '';
    }
    return super.VariableDeclaration({
      ...node,
      declare: false,
    });
  }
}
/**
 * Lists the statements of a namespace. `namespace A.B {}` nests the inner
 * declaration, which counts as an exported member.
 * @param {Node} node - The namespace.
 * @returns {Node[]} The statements.
 */
function namespaceStatements(node) {
  const {body} = node;
  if (body.type === 'TSModuleBlock') {
    return body.body;
  }
  return [{
    type: 'ExportNamedDeclaration',
    declaration: body,
    specifiers: [],
  }];
}
/**
 * Renders a JSDoc `@import` comment for type-only import specifiers,
 * e.g. `import type {OnlyType} from './types'` becomes the single line
 * `@import { OnlyType } from './types.js'` and carries the type
 * information without creating a runtime import.
 * @param {import('@babel/types').ImportSpecifier[]|import('@babel/types').ImportDefaultSpecifier[]|import('@babel/types').ImportNamespaceSpecifier[]} specifiers - The import specifiers.
 * @param {import('@babel/types').StringLiteral} source - The import source.
 * @returns {string} The `@import` JSDoc comment (or an empty string).
 */
function importTypeToJSDoc(specifiers, source) {
  const named = [];
  let defaultName;
  let namespaceName;
  for (const specifier of specifiers) {
    if (specifier.type === 'ImportSpecifier') {
      const {imported, local} = specifier;
      const original = imported.name ?? JSON.stringify(imported.value);
      named.push(original === local.name ? original : `${original} as ${local.name}`);
    } else if (specifier.type === 'ImportDefaultSpecifier') {
      defaultName = specifier.local?.name;
    } else if (specifier.type === 'ImportNamespaceSpecifier') {
      namespaceName = specifier.local?.name;
    }
  }
  const parts = [];
  if (defaultName) {
    parts.push(defaultName);
  }
  if (named.length) {
    parts.push('{ ' + named.join(', ') + ' }');
  }
  if (namespaceName) {
    parts.push('* as ' + namespaceName);
  }
  if (!parts.length) {
    return '';
  }
  return `/** @import ${parts.join(', ')} from '${jsImportSource(source)}' */`;
}
/**
 * Rewrites a TypeScript import specifier to its JavaScript counterpart,
 * e.g. `./types` becomes `./types.js`.
 * @param {import('@babel/types').StringLiteral} source - The import source.
 * @returns {string} The JavaScript module specifier.
 */
function jsImportSource(source) {
  const raw = source.value;
  if (!raw.startsWith('.') && !raw.startsWith('/')) {
    return raw;
  }
  if (/\.(ts|tsx|mts|cts)$/.test(raw)) {
    return raw.replace(/\.(ts|tsx|mts|cts)$/, '.js');
  }
  if (!/\.[a-zA-Z][a-zA-Z0-9]*$/.test(raw)) {
    return raw + '.js';
  }
  return raw;
}
/**
 * Marks enums and namespaces that add to an earlier declaration of the same
 * name (`enum`, `namespace`, `class` or `function`), since JavaScript
 * would reject a second declaration.
 * @param {Node[]} body - The statements of one block.
 */
function markRepeatedDeclarations(body) {
  const seen = new Set();
  for (const statement of body) {
    const node = statement.declaration ?? statement;
    const name = node.id?.name;
    if (!name || isTypeOnlyStatement(node)) {
      continue;
    }
    if (node.type === 'TSEnumDeclaration' || node.type === 'TSModuleDeclaration') {
      node.extendsExisting = seen.has(name);
    }
    seen.add(name);
  }
}
/**
 * Lists the names that need no value import or export: they are declared as
 * types here, or imported and then only mentioned in types. An import that
 * is never mentioned stays, because it could have been meant for its side effects.
 * An import that shares its name with a local value can only be a type.
 * @param {import('@babel/types').Program} program - The program, before conversion.
 * @returns {{imports: Set<string>, exports: Set<string>}} The names.
 */
function findTypeOnlyNames(program) {
  const {values, types} = referencedNames(program);
  const declared = new Set();
  const declaredTypes = new Set();
  for (const statement of program.body) {
    const node = statement.declaration ?? statement;
    const names = node.type === 'VariableDeclaration' ?
      node.declarations.flatMap(({id}) => bindingNames(id)) :
      bindingNames(node.id);
    const target = isTypeOnlyStatement(node) ? declaredTypes : declared;
    names.forEach((name) => target.add(name));
  }
  const imports = new Set();
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') {
      continue;
    }
    for (const specifier of statement.specifiers) {
      const {name} = specifier.local;
      const isType = statement.importKind === 'type' || specifier.importKind === 'type';
      const onlyInTypes = types.has(name) && !values.has(name);
      if (isType || onlyInTypes || declared.has(name)) {
        imports.add(name);
      }
    }
  }
  const exports = new Set([...imports, ...declaredTypes]);
  declared.forEach((name) => exports.delete(name));
  return {
    imports,
    exports,
  };
}
/**
 * Attaches JSDoc comment blocks to the AST nodes which carry TypeScript types.
 * @param {Node} node - The node to annotate recursively.
 * @param {Node[]} parents - The current parent stack.
 */
function annotate(node, parents) {
  if (!node || typeof node !== 'object') {
    return;
  }
  parents.push(node);
  const {type} = node;
  if (Array.isArray(node.body) && type !== 'TSInterfaceBody') {
    collectOverloads(node.body);
    node.body = mergeInterfaces(dropAmbient(node.body));
    markRepeatedDeclarations(node.body);
  }
  const isNamespace = type === 'TSModuleDeclaration' && !node.declare;
  if (isNamespace && !parents.some((parent) => parent !== node && parent.type === type)) {
    qualifyNamespaceTypes(node);
  }
  if (nodeIsFunctionLike(node)) {
    if ((type === 'ClassMethod' || type === 'ClassPrivateMethod') && node.kind === 'constructor') {
      injectParameterProperties(node);
    }
    for (const overload of node.overloads ?? []) {
      attachComment(node, overloadLines(overload), parents);
    }
    const lines = [...modifierLines(node), ...jsdocLinesFromFunction(node)];
    if (lines.length) {
      attachComment(node, lines, parents);
    }
  } else if (type === 'ClassProperty' || type === 'ClassPrivateProperty') {
    const annotation = declaredType(node.typeAnnotation?.typeAnnotation, node.value);
    if (annotation) {
      const type = node.optional ? `(${annotation})|undefined` : annotation;
      attachComment(node, [...modifierLines(node), `@type {${type}}`], parents);
    } else if (modifierLines(node).length) {
      attachComment(node, modifierLines(node), parents);
    }
  } else if (type === 'ClassDeclaration' || type === 'ClassExpression') {
    const lines = templateLines(node);
    const parentArguments = node.superTypeParameters?.params;
    if (parentArguments?.length) {
      const parent = memberExpressionToJSDoc(node.superClass);
      lines.push(`@extends {${parent}<${parentArguments.map(tsTypeToJSDoc).join(', ')}>}`);
    }
    for (const entry of node.implements ?? []) {
      lines.push(`@implements {${heritageEntryToJSDoc(entry, tsTypeToJSDoc)}}`);
    }
    if (lines.length) {
      attachComment(node, lines, parents);
    }
  } else if (type === 'VariableDeclaration' && !node.declare) {
    collectVariableTypeComments(node, parents);
  }
  // recurse into children using Babel's own visitor keys
  for (const key of VISITOR_KEYS[type] ?? []) {
    const child = node[key];
    if (Array.isArray(child)) {
      for (const entry of child) {
        annotate(entry, parents);
      }
    } else if (child && typeof child === 'object' && child.type) {
      annotate(child, parents);
    }
  }
  parents.pop();
}
/**
 * Attaches a JSDoc comment (built from `lines`) to a suitable statement-level host node.
 * @param {Node} node - The annotated node.
 * @param {string[]} lines - The JSDoc lines.
 * @param {Node[]} parents - The parent stack.
 */
function attachComment(node, lines, parents) {
  let host = findCommentHost(node, parents);
  if (!host) {
    host = node;
  }
  const comment = makeComment(node, lines, parents);
  host.leadingComments = [...(host.leadingComments || []), comment];
}
/**
 * Finds the statement-ish node where a JSDoc comment should live.
 * For `const f = (a) => {}` the comment belongs on the VariableDeclaration,
 * for `export function f` it belongs on the export, because `tsc` ignores a
 * comment between `export` and the declaration.
 * @param {Node} node - The function/property node.
 * @param {Node[]} parents - The parent stack.
 * @returns {Node} The host node.
 */
function findCommentHost(node, parents) {
  const index = parents.findLastIndex(_ => _ === node);
  const parent = parents[index - 1];
  if (parent?.type === 'ExportDefaultDeclaration') {
    return parent;
  }
  if (parent?.type === 'ExportNamedDeclaration') {
    // Inside namespaces the export wrapper is consumed by the namespace
    // emitter, so the comment has to live on the declaration itself.
    if (parents[index - 2]?.type === 'TSModuleBlock') {
      return node;
    }
    return parent;
  }
  if (parent?.type === 'VariableDeclarator') {
    const grand = parents[index - 2];
    if (grand?.type === 'VariableDeclaration') {
      if (parents[index - 3]?.type === 'ExportNamedDeclaration') {
        return parents[index - 3];
      }
      return grand;
    }
  }
  if (parent?.type === 'ExpressionStatement') {
    return parent;
  }
  // Class-methods/properties and object-methods host the comment themselves.
  return node;
}
/**
 * Position of the latest generated comment. Counts down from below -1, which
 * the printer uses for "no comment yet".
 */
let generatedPosition = -1;
/**
 * Creates a Babel CommentBlock node with a fabricated `loc`.
 * The column is derived from the renderer indentation depth of the annotated
 * node (2 spaces per indenting ancestor) so that the comment aligns with the
 * `spaces` of the node's rendered position, independent of the original
 * (namespace-shifted) source column.
 * @param {Node} node - The annotated node.
 * @param {string[]} lines - The JSDoc lines.
 * @param {Node[]} parents - The parent stack.
 * @returns {import('@babel/types').CommentBlock} The comment node.
 */
function makeComment(node, lines, parents) {
  const value = '*\n * ' + lines.join('\n * ');
  // No position in the source, so it never counts as a repeated comment.
  const start = --generatedPosition;
  const startColumn = 2 * renderIndentDepth(node, parents);
  return {
    type: 'CommentBlock',
    value,
    loc: {
      start: {
        index: start,
        line: node.loc?.start?.line ?? 1,
        column: startColumn,
      },
      end: {
        index: start,
        line: node.loc?.start?.line ?? 1,
        column: startColumn,
      },
    },
  };
}
/**
 * Node types whose renderer increases the indentation level by one (`this.numSpaces++`).
 * @type {Set<string>}
 */
const indentingNodeTypes = new Set([
  'ClassDeclaration',
  'ClassExpression',
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'ObjectMethod',
  'ClassMethod',
  'ClassPrivateMethod',
  'BlockStatement',
  'IfStatement',
  'ObjectExpression',
  'ArrayExpression',
  'ObjectPattern',
  'ParenthesizedExpression',
  'JSXElement',
  'JSXFragment',
  'TSEnumDeclaration',
  'TSModuleDeclaration',
]);
/**
 * Counts the renderer indentation levels that nest `node`, so comments can be
 * placed at the column the stringifier will use (`2` spaces per level).
 * @param {Node} node - The annotated node.
 * @param {Node[]} parents - The parent stack.
 * @returns {number} The indentation depth of the node.
 */
function renderIndentDepth(node, parents) {
  const index = parents.findLastIndex(_ => _ === node);
  let depth = 0;
  for (let i = index - 1; i >= 0; i--) {
    if (indentingNodeTypes.has(parents[i].type)) {
      depth++;
    }
  }
  return depth;
}
/**
 * Attaches `@type` comments for typed variable declarations.
 * @param {import('@babel/types').VariableDeclaration} node - The declaration node.
 * @param {Node[]} parents - The parent stack.
 */
function collectVariableTypeComments(node, parents) {
  const [, second] = node.declarations;
  for (const declarator of node.declarations) {
    const type = declaredType(declarator.id.typeAnnotation?.typeAnnotation, declarator.init);
    if (!type) {
      continue;
    }
    // A comment in front of the statement would apply to every variable.
    const host = second ? declarator : node;
    const line = `@type {${type}}`;
    if (host === node) {
      const isExported = parents[parents.length - 2]?.type === 'ExportNamedDeclaration';
      const isInNamespace = parents[parents.length - 3]?.type === 'TSModuleBlock';
      const target = isExported && !isInNamespace ? parents[parents.length - 2] : node;
      const comments = target.leadingComments ?? [];
      target.leadingComments = [...comments, makeComment(node, [line], parents)];
      continue;
    }
    const comment = makeComment(node, [], parents);
    comment.value = `* ${line} `;
    // No column, so it stays on the line of the variable.
    comment.loc.start.column = -1;
    host.leadingComments = [comment];
  }
}
/**
 * A roundtrip between TypeScript code -> JavaScript code with JSDoc types.
 * @param {string} code - The TypeScript code.
 * @param {object} [options] - Options for the conversion.
 * @param {boolean} [options.filename] - Unused placeholder, kept for API symmetry.
 * @returns {string} The converted JavaScript code.
 */
function ts2js(code, options = {}) {
  const ast = parseTS(code);
  const stringifier = new ToJS();
  stringifier.typeOnlyNames = findTypeOnlyNames(ast.program);
  annotate(ast.program, []);
  const source = stringifier.toSource(ast);
  return stringifier.getHeader() + source;
}
/**
 * Parses TypeScript code, automatically falling back to TSX (JSX) mode
 * when the input contains JSX elements.
 * @param {string} code - The TypeScript code.
 * @returns {import('@babel/parser').ParseResult<import('@babel/types').File>} The parsed AST.
 */
function parseTS(code) {
  try {
    return parse(code, {
      sourceType: 'module',
      plugins: ['typescript'],
    });
  } catch (e) {
    return parse(code, {
      sourceType: 'module',
      plugins: [['typescript', {
        isTSX: true,
      }], 'jsx'],
    });
  }
}
export {ts2js, tsTypeToJSDoc, ToJS};
/**
 * @file
 * @todo Consider rendering nested namespaces leading flat, so their member
 * columns align with the source indentation.
 */
