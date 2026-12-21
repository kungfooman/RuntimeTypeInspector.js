/**
 * @import {GenericTargetParam} from './genericTargetInfo.js'
 * @import {HeaderToken} from './headerTokens.js'
 */
/**
 * @typedef {object} OuterGeneric
 * @property {Array<{name: string, symbol: import('typescript').Symbol|undefined}>} params - The enclosing view parameters with their checker handles.
 * @property {Array<string>} args - The enclosing live input values.
 */
/**
 * @typedef {object} AbstractReferenceView
 * @property {import('typescript').Symbol} symbol - The holder handle.
 * @property {object} generic - The inputs tracking the specialization.
 * @property {Array<HeaderToken>} tokens - The alias spelling header.
 */
/**
 * Builds the abstract view for a generic reference whose arguments are not
 * all bound, because digging a nested `Double<Value>` must keep a working
 * Value input instead of probing the bare name or dropping the inputs
 * entirely. Arguments that are outer parameters resolve through the outer
 * view by symbol, never by spelling, so a mapped key that merely shares an
 * outer parameter's name stays its own: a live outer value substitutes in, while an unbound
 * parameter stays blank so the probe never sees a bare name. The type
 * alone cannot always name its holder: clicking `Double<string>` inside
 * the DoubleString preview resolves the instantiation through the viewed
 * alias, so the caller passes the reference name handle and the holder
 * behind it wins over the look-through alias. Parameter handles and
 * look-through aliases without parameters keep the old resolution, so only
 * a real holder redirects. The evaluated type alone cannot always name its
 * arguments either: a mapped instantiation like `Partial<Todo>` reports no
 * type arguments at all, so the caller passes the written reference node
 * and texts plus argument types resolve from its syntax instead.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Type} resolved - The referenced type.
 * @param {Array<string>} written - The written argument texts, positionally.
 * @param {OuterGeneric|undefined} [outer] - The enclosing view parameters with live values.
 * @param {import('typescript').Symbol|undefined} [holder] - The reference name handle, when the type alone misnames its holder.
 * @param {import('typescript').TypeReferenceNode|undefined} [node] - The written reference, when the evaluated type spread its arguments away.
 * @returns {AbstractReferenceView|undefined} The abstract view parts, if the target declares parameters.
 * @example
 * abstractReferenceEntry(ts, checker, doubleValue, ['Value']); // returns blank Value input parts
 */
import {abstractGenericInfo} from './abstractGenericInfo.js';
import {abstractHeaderTokens} from './abstractHeaderTokens.js';
export function abstractReferenceEntry(ts, checker, resolved, written, outer, holder, node) {
  const abstract = abstractGenericInfo(ts, resolved, checker, holder);
  if (abstract === undefined || abstract.params.length === 0) {
    return undefined;
  }
  const syntax = node === undefined ? undefined : node.typeArguments;
  let texts = written;
  let inputs = abstract.argTypes;
  if (syntax !== undefined) {
    try {
      texts = syntax.map((arg) => arg.getText());
      inputs = syntax.map((arg) => checker.getTypeFromTypeNode(arg));
    } catch {
      texts = written;
      inputs = abstract.argTypes;
    }
  }
  const live = new Map();
  if (outer !== undefined) {
    outer.params.forEach((param, index) => {
      const value = outer.args[index];
      if (value !== undefined && value !== '') {
        live.set(param.symbol, value);
      }
    });
  }
  const args = abstract.params.map((param, index) => {
    const text = texts[index];
    const input = inputs[index];
    if (input !== undefined && input.isTypeParameter() && live.has(input.symbol)) {
      return live.get(input.symbol) ?? '';
    }
    if (text === undefined || input === undefined || input.isTypeParameter()) {
      return '';
    }
    return text;
  });
  const generic = {
    qualified: abstract.targetName,
    params: abstract.params.map((param) => {
      return {name: param.name, symbol: param.symbol, constraintNode: param.constraintNode};
    }),
    args,
    argTypes: inputs,
  };
  return {
    symbol: abstract.symbol,
    generic,
    tokens: abstractHeaderTokens(abstract.targetName, abstract.params),
  };
}
