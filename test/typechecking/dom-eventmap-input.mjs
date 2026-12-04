/**
 * `keyof` over a DOM library type resolves because the transpiler harvests
 * the referenced interfaces out of TypeScript's lib.dom.d.ts (the same file
 * tsc reads): quoted event names keep their spelling, heritage rides as an
 * intersection, and the set closes over `extends` parents, so `keyof`
 * sees inherited members. Passing a browser event name where
 * `keyof HTMLElementEventMap` (or a mapped type over it) is expected no
 * longer reports a type error, while unknown names still warn. tsc
 * counter-check needs the DOM library:
 * npx tsc --noEmit --allowJs --checkJs --strict --lib es2022,dom <file>
 * which stays green if and only if each `@ts-expect-error` below is
 * consumed and nothing else errors; `*-errors.json` pins the same
 * sequence for RTI. Member types stay shallow (one event map does not drag
 * in half the library, and names outside lib.dom.d.ts still warn).
 * `keyof` over a union of maps reads the keys common to every member
 * (matching tsc): a name from only one side still warns. Constrained
 * generics resolve when the argument satisfies the bound
 * (`keyof NodeListOf<Node>` reads the inherited members).
 */
/** @typedef {keyof HTMLElementEventMap} ClickableEventName */
/**
 * @template {(...args: any[]) => any} H
 * @param {{[K in keyof HTMLElementEventMap]?: H}} handlers
 */
export function onMany(handlers) {
  return handlers;
}
/**
 * @param {ClickableEventName} name
 */
export function onEvent(name) {
  return name;
}
/**
 * @param {keyof Window} name
 */
export function onWindowProp(name) {
  return name;
}
/**
 * @param {keyof (HTMLElementEventMap | WindowEventMap)} name
 */
export function onEitherMap(name) {
  return name;
}
/**
 * @param {ReadableStreamReadDoneResult<string>} result
 */
export function takeDone(result) {
  return result;
}
/**
 * @param {keyof NodeListOf<Node>} name
 */
export function onNodeListKey(name) {
  return name;
}
onEvent('click');
onMany({focus: () => {}, keydown: () => {}, pointerdown: () => {}});
onWindowProp('document');
// @ts-expect-error: notakey is no browser event name
onEvent('notakey');
onEitherMap('click');
// @ts-expect-error: afterprint is a Window-only event name
onEitherMap('afterprint');
// @ts-expect-error: notakey is in neither map
onEitherMap('notakey');
takeDone({done: true, value: 'x'});
// @ts-expect-error: value is no string
takeDone({done: true, value: 1});
onNodeListKey('length');
onNodeListKey('item');
// @ts-expect-error: notakey is no NodeList key
onNodeListKey('notakey');
console.log('ok');
