/**
 * Inference through a mapped type alias falls back to the value's own keys: `takeMap` infers `MapType` from its argument through `ListenerMap<MapType, ...>`, whose `keyof MapType` iterable has nothing to iterate while `MapType` is still unpinned, so the checker used to fail closed with `validateMapping: missing tempTypeObject` on well-formed listener maps. The fallback materializes the mapping from the passed object's keys (own plus prototype members, so class methods are seen exactly like `keyof` sees them) and every value is still checked against its per-key listener, so well-formed maps pass and non-function listeners still warn. Identity results (`MapType[MapKey]`) pass every key as `unknown` like tsc does, and identities over a record or object constraint resolve every key against the constraint (record members check against the value type, keys a literal constraint does not name pass as `unknown` like the inferred shape extending it). `as Exclude` drops are kept because tsc checks every source value and never excess-checks inferred targets, and results tsc cannot infer through (conditionals over the erased template, shadowed key variables) stay failing closed. Deliberate gaps with tsc verdicts: primitives carry no keys to infer from, so they warn while tsc collapses the map to `{}` and accepts every non-nullish value (`null` warns on both sides); template-literal `as` renames keep the key best-effort while tsc reverse-infers the source and excess-checks it; symbol keys are never collected; non-identity results over constraint bases stay failing closed while tsc infers through; fully literal constraints excess-fail extra keys while tsc infers through; function values only check `typeof` (so a mistyped handler body passes RTI while tsc rejects it, exactly like concrete maps already did); inference stays per-argument, so a second parameter cannot retroactively fail the first. Every throwing call carries `@ts-expect-error`, so a tsc-strict run is green if and only if each directive is consumed and nothing else errors; `*-errors.json` pins the same sequence for RTI.
 */
/**
 * @template {string} EventName - The name of the subscribed event, one key of the event map
 * @template {object} EventMap - The map from event names to event payloads
 * @template [EventTarget=object] - The target the listener receives alongside the event
 * @typedef {(
 *   event: (Pick<EventMap, EventName & keyof EventMap> & {
 *     [type: string]: {
 *       kind: string
 *     }
 *   })[EventName] & {
 *     target: EventTarget
 *   }
 * ) => void} Listener
 */
/**
 * @template MapType - The source shape the mapping iterates over
 * @template {object} EventMap - The map from event names to event payloads
 * @template [EventTarget=object] - The target the listener receives alongside the event
 * @typedef {{
 *   [MapKey in keyof MapType]: Listener<MapKey & string, EventMap, EventTarget>
 * }} ListenerMap
 */
/**
 * @typedef {{
 *   layeradd: {
 *     layer: string
 *   }
 * }} WidgetEventMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ListenerMap<MapType, WidgetEventMap, object>} value - The map to check
 */
export function takeMap(value) {
  return value;
}
/**
 * @param {ListenerMap<WidgetEventMap, WidgetEventMap, object>} value - The map to check
 */
export function takeConcrete(value) {
  return value;
}
/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey]
 * }} IdentityMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {IdentityMap<MapType>} value - The map to check
 */
export function takeIdent(value) {
  return value;
}
/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey] extends number ? number : string
 * }} ConditionalMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ConditionalMap<MapType>} value - The map to check
 */
export function takeCond(value) {
  return value;
}
/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType as Exclude<MapKey, "drop">]: number
 * }} ExcludeDropMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {ExcludeDropMap<MapType>} value - The map to check
 */
export function takeExclude(value) {
  return value;
}
/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: number
 * }} DirectNumberMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {DirectNumberMap<MapType>} value - The map to check
 */
export function takeDirect(value) {
  return value;
}
/**
 * @template ShadowedMap - The source shape whose key scope is shadowed
 * @typedef {{
 *   [ShadowedMap in keyof ShadowedMap]: number
 * }} ShadowMap
 */
/**
 * @template ShadowedMap - The source shape whose key scope is shadowed
 * @param {ShadowMap<ShadowedMap>} value - The map to check
 */
export function takeShadow(value) {
  return value;
}
/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: MapType[MapKey] | undefined
 * }} UnionResultMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {UnionResultMap<MapType>} value - The map to check
 */
export function takeUnionRes(value) {
  return value;
}
/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: {
 *     [InnerKey in keyof MapType[MapKey]]: number
 *   }
 * }} NestedMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {NestedMap<MapType>} value - The map to check
 */
export function takeNested(value) {
  return value;
}
/**
 * @template MapType - The source shape inferred from the passed map
 * @typedef {{
 *   [MapKey in keyof MapType]: {
 *     [InnerKey in keyof MapType[MapKey]]: MapType[MapKey][InnerKey] extends number ? {
 *       n: number
 *     } : {
 *       s: string
 *     }
 *   }
 * }} NestedConditionalMap
 */
/**
 * @template MapType - The source shape inferred from the passed map
 * @param {NestedConditionalMap<MapType>} value - The map to check
 */
export function takeNestedCond(value) {
  return value;
}
/**
 * @template {Record<string, number>} ConstrainedMap - The constraint the inferred shape must extend
 * @typedef {{
 *   [MapKey in keyof ConstrainedMap]: ConstrainedMap[MapKey]
 * }} ConstrainedIdentityMap
 */
/**
 * @template {Record<string, number>} ConstrainedMap - The constraint the inferred shape must extend
 * @param {ConstrainedIdentityMap<ConstrainedMap>} value - The map to check
 */
export function takeConstrained(value) {
  return value;
}
/** @typedef {Record<string, number>} MyMap */
/**
 * @template {MyMap} TypedefMap - The typedef constraint the inferred shape must extend
 * @typedef {{
 *   [MapKey in keyof TypedefMap]: TypedefMap[MapKey]
 * }} TypedefConstrainedMap
 */
/**
 * @template {MyMap} TypedefMap - The typedef constraint the inferred shape must extend
 * @param {TypedefConstrainedMap<TypedefMap>} value - The map to check
 */
export function takeTypedefConstrained(value) {
  return value;
}
/**
 * @template {number[]} ArrayMap - The array constraint the inferred tuple must extend
 * @typedef {{
 *   [MapKey in keyof ArrayMap]: ArrayMap[MapKey]
 * }} ArrayConstrainedMap
 */
/**
 * @template {number[]} ArrayMap - The array constraint the inferred tuple must extend
 * @param {ArrayConstrainedMap<ArrayMap>} value - The map to check
 */
export function takeArrayConstrained(value) {
  return value;
}
class Widget {
  constructor() {
    this.name = 'widget';
  }
  render() {
    return this.name;
  }
}
/**
 * @typedef {{
 *   layer: string
 * }} LayerEvent
 */
/** @param {LayerEvent} event - The added layer */
function addLayer({layer}) {
  console.log(layer);
}
takeMap({layeradd: addLayer}); // ok: inferred MapType pins to the passed shape
takeConcrete({layeradd: addLayer}); // ok: concrete MapType materializes directly
// @ts-expect-error: 42 is no listener function
takeMap({layeradd: 42});
takeIdent({a: 1, b: 'x'}); // ok: identity infers the source shape
// @ts-expect-error: conditionals block inference, nothing satisfies the target
takeCond({a: 1, b: 'x'});
// @ts-expect-error: conditionals block inference, nothing satisfies the target
takeCond({a: true});
takeExclude({keep: 1, drop: 2}); // ok: every source value is a number
// @ts-expect-error: string is no number
takeExclude({keep: 1, drop: 'x'});
// @ts-expect-error: boolean is no number
takeExclude({other: true});
// @ts-expect-error: render is no number
takeDirect(new Widget());
// @ts-expect-error: shadowed key variables resolve to nothing usable
takeShadow({a: 1});
takeUnionRes({a: 'x'}); // ok: the union always accepts the inferred member
takeNested({outer: {inner: 1}}); // ok: every level infers from its source
// @ts-expect-error: string is no number
takeNested({outer: {inner: 'x'}});
// @ts-expect-error: a primitive is no nested map
takeNested({outer: 5});
// @ts-expect-error: nested conditionals block inference like top-level ones
takeNestedCond({a: {inner: 1}});
takeConstrained({a: 1, b: 2}); // ok: every member satisfies the constraint
// @ts-expect-error: string is no number
takeConstrained({a: 'x'});
// @ts-expect-error: null is no map
takeIdent(null);
// @ts-expect-error: null is neither a map nor undefined
takeUnionRes(null);
// @ts-expect-error: null extends no record constraint
takeConstrained(null);
takeTypedefConstrained({a: 1}); // ok: the typedef resolves before checking
// @ts-expect-error: string is no number
takeTypedefConstrained({a: 'x'});
takeArrayConstrained([1, 2]); // ok: every index satisfies the element type
// @ts-expect-error: string is no number
takeArrayConstrained([1, 'x']);
console.log('ok');
