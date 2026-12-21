/**
 * @import {GenericTargetParam} from './genericTargetInfo.js'
 * @import {HeaderToken} from './headerTokens.js'
 */
/**
 * Spells the abstract header from the holder name plus one token per
 * parameter, because the resolved shape header would dump every apparent
 * member while the user clicked the alias name and wants the alias
 * itself. A constrained parameter links its constraint, the same type
 * the Inputs section boxes, while a bare parameter links its live input,
 * because with no constraint there is no shape to dig but there is still
 * an input to type into.
 * @param {string} qualified - The holder name.
 * @param {Array<GenericTargetParam>} params - One entry per type parameter.
 * @returns {Array<HeaderToken>} The name plus bracketed parameter tokens.
 * @example
 * abstractHeaderTokens('Double', doubleParams);
 * // returns Double, <, linked Value, >
 */
export function abstractHeaderTokens(qualified, params) {
  /** @type {Array<HeaderToken>} */
  const tokens = [{text: qualified}];
  if (params.length === 0) {
    return tokens;
  }
  tokens.push({text: '<'});
  params.forEach((param, index) => {
    if (index > 0) {
      tokens.push({text: ', '});
    }
    if (param.constraint === undefined) {
      tokens.push({text: param.name, param: index, symbol: param.symbol});
    } else {
      tokens.push({text: param.name, link: 'type', type: param.constraint, symbol: param.symbol});
    }
  });
  tokens.push({text: '>'});
  return tokens;
}
