/**
 * Inference through a mapped type alias falls back to the value's own keys: `takeMap` infers `M` from its argument through `ListenerMap<M, ...>`, whose `keyof M` iterable has nothing to iterate while `M` is still unpinned, so the checker used to fail closed with `validateMapping: missing tempTypeObject` on well-formed listener maps. The fallback materializes the mapping from the passed object's keys instead, and every value is still checked against its per-key listener, so well-formed maps pass and non-function listeners still warn. Every throwing call carries `@ts-expect-error`, so a tsc-strict run is green if and only if each directive is consumed and nothing else errors; `*-errors.json` pins the same sequence for RTI.
 */
/**
 * @template {string} K
 * @template {object} E
 * @template [T=object]
 * @typedef {(e: (Pick<E, K & keyof E> & {[type: string]: {kind: string}})[K] & {target: T}) => void} Listener
 */
/**
 * @template M
 * @template {object} E
 * @template [T=object]
 * @typedef {{[K in keyof M]: Listener<K & string, E, T>}} ListenerMap
 */
/** @typedef {{layeradd: {layer: string}}} WidgetEventMap */
/**
 * @template M
 * @param {ListenerMap<M, WidgetEventMap, object>} m
 */
export function takeMap(m) {
  return m;
}
/**
 * @param {ListenerMap<WidgetEventMap, WidgetEventMap, object>} m
 */
export function takeConcrete(m) {
  return m;
}
/** @param {{layer: string}} e */
function addLayer({layer}) {
  console.log(layer);
}
takeMap({layeradd: addLayer}); // ok: inferred M pins to the passed shape
takeConcrete({layeradd: addLayer}); // ok: concrete M materializes directly
// @ts-expect-error: 42 is no listener function
takeMap({layeradd: 42});
console.log('ok');
