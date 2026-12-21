import {dump, installFakeBrowser} from '../../../src-unittest/index.js';
import {allByClass, createFakeAce, sleep} from '../editorDig.spec.js';
import {specService} from '../spec-program.js';
import {attachHoverCard} from './attachHoverCard.js';
/**
 * Attaches the hover card to a fake ACE editor holding a source, with the
 * card element measuring as a fixed box so the distance check has a shape.
 * @param {string} src - The editor text.
 * @param {object} [handlers] - The optional dig handlers.
 * @returns {{editor: object, tooltip: object, hide: Function}} The parts.
 */
function attach(src, handlers = {}) {
  const editor = createFakeAce().edit();
  editor.setValue(src);
  const {ts, services, files} = specService(src, 'input.js');
  const tooltip = document.createElement('div');
  tooltip.getBoundingClientRect = () => {
    return {left: 0, right: 100, top: 0, bottom: 100};
  };
  const options = {ts, services, fileName: 'input.js', files, tooltip, ...handlers};
  const {hide} = attachHoverCard(editor, options);
  return {editor, tooltip, hide};
}
/**
 * Rests the fake mouse on a column of the first row past the rest time.
 * @param {object} editor - The fake editor.
 * @param {number} column - The column under the pointer.
 * @returns {Promise<void>} Resolves once the card had time to open.
 */
async function restOn(editor, column) {
  const offsetX = (column + 0.5) * editor.renderer.characterWidth;
  editor.renderer.pixelToScreenCoordinates = () => {
    return {row: 0, column: column + 1, offsetX};
  };
  editor.container.fire('mousemove', {pageX: 0, pageY: 0, clientX: 50, clientY: 50});
  await sleep(450);
}
// We want: a resting mouse on a JSDoc typed name to open the card with the
// declared union as final type, because the JSDoc annotation and not the
// initializer decides the type, and showing it is the point of the hover.
async function testRestOpensCard() {
  const restore = installFakeBrowser();
  try {
    const src = '/** @type {string | number} */ let value = 1;';
    const {editor, tooltip} = attach(src);
    await restOn(editor, src.indexOf('value'));
    const [final] = allByClass(tooltip, 'hover-final');
    return tooltip.style.display === 'block' && dump(final) === 'string | number';
  } finally {
    restore();
  }
}
// We want: no dig links in a card without dig handlers, because the repl
// editors have no Type Explorer for a link to open.
async function testNoHandlersNoLinks() {
  const restore = installFakeBrowser();
  try {
    const src = '/** @type {{name: string}} */ const todo = {name: ""};';
    const {editor, tooltip} = attach(src);
    await restOn(editor, src.indexOf('todo'));
    return (
      tooltip.style.display === 'block' &&
      allByClass(tooltip, 'dig-token').length === 0
    );
  } finally {
    restore();
  }
}
// We want: the returned hide to close the open card, because the page owns
// moments the card cannot see, like replacing the editor text.
async function testHideClosesCard() {
  const restore = installFakeBrowser();
  try {
    const src = 'const count = 1;';
    const {editor, tooltip, hide} = attach(src);
    await restOn(editor, src.indexOf('count'));
    const opened = tooltip.style.display === 'block';
    hide();
    return opened && tooltip.style.display === 'none';
  } finally {
    restore();
  }
}
const tests = [
  testRestOpensCard,
  testNoHandlersNoLinks,
  testHideClosesCard,
];
export {tests};
