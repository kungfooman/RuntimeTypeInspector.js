import {dump} from '../../src-unittest/index.js';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {allByClass, bootEditor, sleep} from './editorDig.spec.js';
const here = path.dirname(fileURLToPath(import.meta.url));
/**
 * Moves the fake mouse onto a row and column without waiting: the renderer
 * maps every pixel there, the pixel offset sits in the middle of that
 * character, and the tooltip measures as a fixed box so the distance check
 * has a rectangle.
 * @param {object} mod - The booted editor module.
 * @param {string} src - The demo source, loaded unless it already is.
 * @param {number} row - The screen row under the pointer.
 * @param {number} column - The screen column of the character under the pointer.
 * @returns {object} The hover card element.
 */
function moveTo(mod, src, row, column) {
  if (mod.editor.getValue() !== src) {
    mod.editor.setValue(src);
  }
  const {characterWidth} = mod.editor.renderer;
  // The middle of a glyph rounds to the caret gap on its right, so the
  // rounded column alone would already name the next character.
  const offsetX = (column + 0.5) * characterWidth;
  mod.editor.renderer.pixelToScreenCoordinates = () => {
    return {row, column: column + 1, offsetX};
  };
  const tooltip = globalThis.document.getElementById('tooltip');
  tooltip.getBoundingClientRect = () => {
    return {left: 0, right: 100, top: 0, bottom: 100};
  };
  mod.editor.container.fire('mousemove', {pageX: 0, pageY: 0, clientX: 50, clientY: 50});
  return tooltip;
}
/**
 * Moves the fake mouse onto a name without waiting, one column into it.
 * @param {object} mod - The booted editor module.
 * @param {string} src - The demo source, loaded unless it already is.
 * @param {string} marker - The non-comment line text holding the name.
 * @param {string} name - The hovered name inside that line.
 * @returns {object} The hover card element.
 */
function moveOnto(mod, src, marker, name) {
  const lines = src.split('\n');
  const row = lines.findIndex((text) => {
    return text.trimStart().startsWith('//') === false && text.includes(marker);
  });
  const column = lines[row].indexOf(name) + 1;
  return moveTo(mod, src, row, column);
}
/**
 * Rests the fake mouse on a name past the rest time, so the card opens.
 * @param {object} mod - The booted editor module.
 * @param {string} src - The demo source.
 * @param {string} marker - The non-comment line text holding the name.
 * @param {string} name - The hovered name inside that line.
 * @returns {Promise<object>} The hover card element.
 */
async function hoverName(mod, src, marker, name) {
  const tooltip = moveOnto(mod, src, marker, name);
  await sleep(600);
  return tooltip;
}
/**
 * Finds the title bar button of a card by its label.
 * @param {object} card - The card element.
 * @param {string} label - The button text.
 * @returns {object|undefined} The button, if the card shows it.
 */
function cardButton(card, label) {
  return allByClass(card, 'hover-button').find((button) => button.textContent === label);
}
/**
 * Reads the Final and Clicked Type of the isTitle hover card in one demo.
 * @param {string} codeFile - The demo file, deciding the language.
 * @returns {Promise<{final: string, clicked: string, text: string}>} The card parts.
 */
async function isTitleCard(codeFile) {
  const {mod, done} = await bootEditor('hover-istitle-' + codeFile, codeFile);
  try {
    const src = fs.readFileSync(path.join(here, 'code', codeFile), 'utf8');
    const card = await hoverName(mod, src, 'const isTitle', 'isTitle');
    const [final] = allByClass(card, 'hover-final');
    const [clicked] = allByClass(card, 'hover-clicked');
    return {final: dump(final), clicked: dump(clicked), text: dump(card)};
  } finally {
    done();
  }
}
/**
 * Hovering the isTitle variable shows the evaluated true as Final Type and
 * the written IsTitle<string> as Clicked Type in both languages, and none
 * of the old Expanded A, Expanded B or NoTruncated parts.
 * @returns {Promise<boolean>} True when both demos show the pair.
 */
async function testHoverShowsFinalAndClickedType() {
  // The boots share one fake browser, so they run one after another.
  const views = [await isTitleCard('code-00.ts'), await isTitleCard('code-00.js')];
  const wrong = views.filter((view) => {
    return (
      view.final !== 'true' ||
      view.clicked !== 'IsTitle<string>' ||
      view.text.includes('Expanded') ||
      view.text.includes('NoTruncated')
    );
  });
  if (wrong.length > 0) {
    console.warn('expected true and IsTitle<string>, got: ' + JSON.stringify(wrong));
    return false;
  }
  return true;
}
const settingsSource = `type Settings = {
  name: string;
  nested: {first: number; second: number; third: {deep: string; deeper: [string, number, boolean]}};
  a: 1;
  b: 2;
  c: 3;
  d: 4;
  e: 5;
  f: 6;
  g: 7;
  h: 8;
};`;
/**
 * A type too big for the card folds, and clicking one fold opens exactly
 * that part in place: the clicked fold is gone, the text grows, and the
 * other folds stay.
 * @returns {Promise<boolean>} True when the fold opens alone.
 */
async function testHoverFoldOpensInPlace() {
  const {mod, done} = await bootEditor('hover-fold-opens');
  try {
    const card = await hoverName(mod, settingsSource, 'type Settings', 'Settings');
    const [final] = allByClass(card, 'hover-final');
    const before = dump(final);
    const folds = allByClass(final, 'hover-fold');
    const tail = folds.find((fold) => fold.textContent.includes('more'));
    tail.onclick();
    const [opened] = allByClass(card, 'hover-final');
    const after = dump(opened);
    const remaining = allByClass(opened, 'hover-fold');
    const ok = (
      folds.length === 2 &&
      after.length > before.length &&
      after.includes('h: 8;') &&
      remaining.length === 1
    );
    if (!ok) {
      console.warn('expected two folds, then one with h: 8 shown, got: ' + JSON.stringify({before, after}));
    }
    return ok;
  } finally {
    done();
  }
}
/**
 * The plus button escalates every fold at once: the next level has room
 * for the eleven Settings lines, so the tail fold opens and only the
 * nested object on its too wide line stays folded. The minus button leads
 * back to the first view.
 * @returns {Promise<boolean>} True when one escalation shows more and minus undoes it.
 */
async function testHoverPlusEscalates() {
  const {mod, done} = await bootEditor('hover-plus');
  try {
    const card = await hoverName(mod, settingsSource, 'type Settings', 'Settings');
    const first = dump(card);
    cardButton(card, '+').onclick();
    const folds = allByClass(card, 'hover-fold');
    const [final] = allByClass(card, 'hover-final');
    const escalated = dump(final);
    cardButton(card, '-').onclick();
    return (
      folds.length === 1 &&
      escalated.includes('h: 8;') &&
      dump(card) === first
    );
  } finally {
    done();
  }
}
/**
 * Pinning turns the card into a window in the page body that outlives the
 * hover: the hover card hides, Escape leaves the window alone, and only its
 * own close button removes it.
 * @returns {Promise<boolean>} True when the window lives until closed.
 */
async function testPinnedCardOutlivesHover() {
  const {mod, done} = await bootEditor('hover-pin', 'code-00.ts');
  try {
    const src = fs.readFileSync(path.join(here, 'code', 'code-00.ts'), 'utf8');
    const card = await hoverName(mod, src, 'const isTitle', 'isTitle');
    cardButton(card, 'Pin').onclick();
    const hidden = card.style.display === 'none';
    const {body} = globalThis.document;
    const [pinned] = allByClass(body, 'hover-pinned');
    globalThis.document.fire('keydown', {key: 'Escape'});
    const [final] = allByClass(pinned, 'hover-final');
    const kept = allByClass(body, 'hover-pinned').length === 1;
    cardButton(pinned, 'x').onclick();
    const closed = allByClass(body, 'hover-pinned').length === 0;
    return (
      hidden &&
      dump(final) === 'true' &&
      cardButton(pinned, 'Pin') === undefined &&
      kept &&
      closed
    );
  } finally {
    done();
  }
}
/**
 * A name in the card starts a fresh dig at that name: with Settings already
 * dug, clicking its name property opens the property as the only crumb.
 * @returns {Promise<boolean>} True when the dig panel shows the property.
 */
async function testHoverTokenStartsDig() {
  const {mod, done} = await bootEditor('hover-dig');
  try {
    const card = await hoverName(mod, settingsSource, 'type Settings', 'Settings');
    // A dig that is already open must not keep its crumbs.
    mod.editor.selection.moveTo(0, 'type S'.length);
    mod.editor.execCommand('digType');
    const trail = globalThis.document.getElementById('digtrail');
    const before = allByClass(trail, 'crumb').length;
    const [final] = allByClass(card, 'hover-final');
    const properties = allByClass(final, 'dig-token-property');
    const name = properties.find((token) => token.textContent === 'name');
    name.onclick();
    const crumbs = allByClass(trail, 'crumb');
    const rows = globalThis.document.getElementById('digrows');
    const headers = allByClass(rows, 'dig-header');
    return (
      before === 1 &&
      crumbs.length === 1 &&
      dump(crumbs[0]) === 'name' &&
      headers.length === 1
    );
  } finally {
    done();
  }
}
/**
 * The checker's problem under the mouse sits in the card itself, with its
 * code, because the card replaces the separate error tooltip.
 * @returns {Promise<boolean>} True when the card names the problem.
 */
async function testHoverShowsProblem() {
  const {mod, done} = await bootEditor('hover-problem');
  try {
    const card = await hoverName(mod, 'const wrong: number = "one";', 'const wrong', 'wrong');
    const problems = allByClass(card, 'hover-problem');
    return problems.length === 1 && dump(problems[0]).startsWith('TS2322');
  } finally {
    done();
  }
}
/**
 * A squiggle without quick info still opens a card, headed problem and
 * holding the checker's message, and Escape hides it again: the missing
 * expression after the equals sign names nothing a quick info could show.
 * @returns {Promise<boolean>} True when the problem card opens and closes.
 */
async function testProblemWithoutInfoOpensCard() {
  const {mod, done} = await bootEditor('hover-problem-only');
  try {
    // The hover lands one column into the name, so the space before the
    // semicolon puts it on the semicolon.
    const card = await hoverName(mod, 'const empty = ;', 'const empty', ' ;');
    const [heading] = allByClass(card, 'hover-heading');
    const problems = allByClass(card, 'hover-problem');
    const shown = card.style.display === 'block';
    globalThis.document.fire('keydown', {key: 'Escape'});
    return (
      shown &&
      dump(heading) === 'problem' &&
      problems.length === 1 &&
      card.style.display === 'none'
    );
  } finally {
    done();
  }
}
/**
 * The card waits for the mouse to rest: right after a move nothing shows,
 * a mouse that passes one name and rests on the next looks up the second
 * name only, so passing over code never covers the target, and Escape
 * cancels a rest that has not opened its card yet.
 * @returns {Promise<boolean>} True when only the resting spot opens a card.
 */
async function testHoverWaitsForRest() {
  const {mod, done} = await bootEditor('hover-rest');
  try {
    const src = `const passed = 1;
const target = 2;`;
    // Every opened card asks the quick info once, so the calls tell which
    // spots opened a card, even one that a later card replaced.
    const looked = [];
    const lookup = mod.services.getQuickInfoAtPosition;
    mod.services.getQuickInfoAtPosition = (fileName, offset) => {
      looked.push(offset);
      return lookup.call(mod.services, fileName, offset);
    };
    const card = moveOnto(mod, src, 'const passed', 'passed');
    const early = card.style.display === 'block';
    await sleep(100);
    moveOnto(mod, src, 'const target', 'target');
    await sleep(600);
    const [heading] = allByClass(card, 'hover-heading');
    const opened = card.style.display === 'block' && dump(heading) === 'const target';
    const lookups = looked.length;
    globalThis.document.fire('keydown', {key: 'Escape'});
    moveOnto(mod, src, 'const passed', 'passed');
    globalThis.document.fire('keydown', {key: 'Escape'});
    await sleep(600);
    return (
      !early &&
      opened &&
      lookups === 1 &&
      card.style.display === 'none'
    );
  } finally {
    done();
  }
}
/**
 * Only a name the pointer really covers opens a card: empty space right of
 * the line end, below the last line, and the space just past a name all
 * stay quiet, while the last character of the name still opens its card.
 * @returns {Promise<boolean>} True when only the covered name opens a card.
 */
async function testHoverNeedsPointerOverName() {
  const {mod, done} = await bootEditor('hover-pointer-over');
  try {
    // Both lines end in a name, so the old caret clamp landed every pointer
    // right of a line or below the code on the end of that name.
    const src = `const first = 1
const second = first`;
    const secondLength = 'const second = first'.length;
    const nameEnd = 'const second'.length;
    const card = moveTo(mod, src, 1, secondLength + 20);
    await sleep(600);
    const rightOfLine = card.style.display === 'block';
    moveTo(mod, src, 5, secondLength);
    await sleep(600);
    const belowCode = card.style.display === 'block';
    moveTo(mod, src, 1, nameEnd);
    await sleep(600);
    const pastName = card.style.display === 'block';
    moveTo(mod, src, 1, nameEnd - 1);
    await sleep(600);
    const [heading] = allByClass(card, 'hover-heading');
    const onLastCharacter = card.style.display === 'block' && dump(heading) === 'const second';
    return (
      !rightOfLine &&
      !belowCode &&
      !pastName &&
      onLastCharacter
    );
  } finally {
    done();
  }
}
export const tests = [
  testHoverNeedsPointerOverName,
  testHoverWaitsForRest,
  testHoverShowsFinalAndClickedType,
  testHoverFoldOpensInPlace,
  testHoverPlusEscalates,
  testPinnedCardOutlivesHover,
  testHoverTokenStartsDig,
  testHoverShowsProblem,
  testProblemWithoutInfoOpensCard,
];
