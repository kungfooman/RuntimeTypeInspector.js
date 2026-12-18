/**
 * @import {HeaderToken} from './headerTokens.js'
 */
import {headerTokens} from './headerTokens.js';
/**
 * Spells one call or construct signature as header tokens, because the
 * pieces that carry meaning (`new`, the type parameters with their
 * constraints, `?` on optional parameters, `...` on rest parameters) come
 * from TypeScript's own signature and parameter facts, while every parameter
 * and the return type stay clickable tokens. The arrow form
 * (`(a: string) => number`) spells a lone function type, the colon form
 * (`(a: string): number`) spells an overload inside braces or a method.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Signature} signature - The signature to spell.
 * @param {{construct: boolean, arrow: boolean}} form - Construct prefix and arrow or colon return.
 * @param {Array<import('typescript').Type>} ancestry - The ancestor types for cycle guarding.
 * @returns {Array<HeaderToken>} The tokens of the signature.
 * @example
 * // input: type Fn = <T>(value: T, ...more: string[]) => T;
 * signatureTokens(ts, checker, fnSignature, {construct: false, arrow: true}, []);
 * // returns tokens joining to '<T>(value: T, ...more: string[]) => T'
 */
export function signatureTokens(ts, checker, signature, form, ancestry) {
  /** @type {Array<HeaderToken>} */
  const tokens = [];
  if (form.construct) {
    tokens.push({text: 'new '});
  }
  const typeParameters = signature.getTypeParameters() ?? [];
  if (typeParameters.length > 0) {
    tokens.push({text: '<'});
    typeParameters.forEach((typeParameter, index) => {
      if (index > 0) {
        tokens.push({text: ', '});
      }
      tokens.push({text: checker.typeToString(typeParameter), link: 'type', type: typeParameter, symbol: typeParameter.symbol});
      const constraint = typeParameter.getConstraint();
      if (constraint !== undefined) {
        tokens.push({text: ' extends '});
        tokens.push(...headerTokens(ts, checker, constraint, undefined, ancestry));
      }
    });
    tokens.push({text: '>'});
  }
  tokens.push({text: '('});
  signature.getParameters().forEach((parameter, index) => {
    if (index > 0) {
      tokens.push({text: ', '});
    }
    const declaration = parameter.valueDeclaration;
    const isParameter = declaration !== undefined && ts.isParameter(declaration);
    const rest = isParameter && ts.isRestParameter(declaration);
    const optional = isParameter && checker.isOptionalParameter(declaration);
    const prefix = rest ? '...' : '';
    const marker = optional && !rest ? '?' : '';
    tokens.push({text: prefix + parameter.name + marker + ': '});
    const parameterType = checker.getTypeOfSymbol(parameter);
    tokens.push(...headerTokens(ts, checker, parameterType, undefined, ancestry));
  });
  tokens.push({text: form.arrow ? ') => ' : '): '});
  const returnType = checker.getReturnTypeOfSignature(signature);
  tokens.push(...headerTokens(ts, checker, returnType, undefined, ancestry));
  return tokens;
}
