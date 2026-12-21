/**
 * @import {GenericTargetParam} from './genericTargetInfo.js'
 */
/**
 * Fills abstract generic inputs before the user types, because an empty
 * `T` box invites typing while a constrained `U extends string` box can
 * start specialized to its constraint: the live probe resolves either way,
 * and the prefill only ever suggests what the declaration already wrote.
 * @param {Array<GenericTargetParam>} params - One entry per type parameter.
 * @returns {Array<string>} The constraint text or blank, positionally.
 * @example
 * abstractGenericArgs(cappedParams); // returns ['string']
 */
export function abstractGenericArgs(params) {
  return params.map((param) => {
    if (param.constraintNode === undefined) {
      return '';
    }
    return param.constraintNode.getText();
  });
}
