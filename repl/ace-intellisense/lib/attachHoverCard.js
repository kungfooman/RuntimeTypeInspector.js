import {hoverCard} from './hoverCard.js';
import {offsetToRowColumn} from './offsetToRowColumn.js';
import {offsetUnderPointer} from './offsetUnderPointer.js';
import {Div} from '@runtime-type-inspector/runtime';
import {renderHoverCard} from './renderHoverCard.js';
import {spanCovers} from './spanCovers.js';
/**
 * @typedef {object} HoverCardOptions
 * @property {object} ts - The TypeScript compiler API.
 * @property {object} services - The language service that knows the file.
 * @property {string} fileName - The editor's file inside the service.
 * @property {Object<string, string>} files - The live file texts by name.
 * @property {HTMLElement} tooltip - The element the hover card renders into.
 * @property {Function} [onDig] - Digs a clicked type name with a checker.
 * @property {Function} [onDigAt] - Digs a spot of the editor by row and column.
 * @property {Function} [isEnabled] - Tells whether the file is code right now.
 */
/**
 * The card opens only after the mouse rests on one spot this long, so the
 * mouse can travel across the code to its target without a card popping up
 * on every name it passes and covering the one it was heading for.
 */
const hoverRestTime = 400;
/**
 * Gives an ACE editor the hover card: resting the mouse on a name opens a
 * card with its final type, docs and the problems under the mouse, and a
 * squiggle without a name still opens a card for its problem. The card can
 * be pinned as a window that stays open. The tooltip element is the only
 * place the hover state lives: `data-span-start` and `data-span-end` hold
 * the hovered span, and the card keeps its level and opened folds in its
 * own data attributes, which a pinned window copies.
 * Without dig handlers the card works the same, only its names stay text,
 * and while `isEnabled` says no, as for an editor showing JSON, no card opens.
 * @param {object} editor - The ACE editor.
 * @param {HoverCardOptions} options - The service, file and card element.
 * @returns {{hide: Function}} Hides the open card, pinned cards stay.
 * @example
 * const {hide} = attachHoverCard(editor, {ts, services, fileName, files, tooltip});
 * // resting the mouse on a name in editor opens the card in tooltip
 */
export function attachHoverCard(editor, options) {
  const {ts, services, fileName, files, tooltip, onDig, onDigAt, isEnabled} = options;
  let hideTimer;
  let restTimer;
  const cancelRest = () => {
    clearTimeout(restTimer);
    restTimer = undefined;
  };
  const hide = () => {
    cancelRest();
    tooltip.style.display = 'none';
    delete tooltip.dataset.spanStart;
    delete tooltip.dataset.spanEnd;
  };
  // Turns the hovered card into a window of its own that stays where the
  // hover was until it is closed, so a type can stay in view as a reminder
  // while the editor moves on. The window copies the level and the opened
  // folds from the hovered card's data attributes.
  const pin = (card) => {
    const {level, opened} = tooltip.dataset;
    const {left, top} = tooltip.style;
    const box = Div({
      className: 'hover-card hover-pinned',
      dataset: {level, opened},
      style: {left, top, display: 'block'},
    });
    renderHoverCard(box, card, {onPin: pin, onDig, onDigAt});
    document.body.append(box);
    hide();
  };
  // Places the hover card above the hovered name, falling back below it when
  // the name sits at the top edge, so the card never covers the cursor.
  const place = () => {
    const spanStart = Number(tooltip.dataset.spanStart);
    const startLoc = offsetToRowColumn(files[fileName], spanStart);
    const textPos = editor.renderer.textToScreenCoordinates(startLoc.row, startLoc.column);
    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    const height = tooltip.offsetHeight;
    let top = textPos.pageY - height - 5;
    if (top < 0) {
      top = textPos.pageY + editor.renderer.lineHeight + 5;
    }
    tooltip.style.left = textPos.pageX + 'px';
    tooltip.style.top = top + 'px';
    tooltip.style.visibility = 'visible';
  };
  // Opens the card for an offset: the quick info names what is hovered,
  // and a squiggle without quick info still opens a card for its problem.
  const showAt = (tsPos) => {
    const program = services.getProgram();
    const sourceFile = program.getSourceFile(fileName);
    if (sourceFile === undefined) {
      return;
    }
    const checker = program.getTypeChecker();
    let info = services.getQuickInfoAtPosition(fileName, tsPos);
    // The quick info also answers just past a name, over the space or bracket
    // that follows it, so only a name the pointer really covers opens a card.
    if (info !== undefined && !spanCovers(info.textSpan, tsPos)) {
      info = undefined;
    }
    const diagnostics = [
      ...services.getSyntacticDiagnostics(fileName),
      ...services.getSemanticDiagnostics(fileName),
    ];
    const model = hoverCard(ts, sourceFile, checker, info, tsPos, diagnostics);
    let span;
    if (info !== undefined) {
      span = info.textSpan;
    } else if (model.problems.length > 0) {
      const [problem] = model.problems;
      span = {start: problem.start, length: Math.max(problem.length, 1)};
    } else {
      return;
    }
    tooltip.dataset.spanStart = String(span.start);
    tooltip.dataset.spanEnd = String(span.start + span.length);
    tooltip.dataset.level = '0';
    tooltip.dataset.opened = '[]';
    const {row, column} = offsetToRowColumn(files[fileName], span.start);
    const card = {model, checker, row, column};
    renderHoverCard(tooltip, card, {onPin: pin, onDig, onDigAt, onResize: place});
  };
  tooltip.addEventListener('mouseenter', () => {
    if (hideTimer) {
      clearTimeout(hideTimer);
    }
  });
  tooltip.addEventListener('mouseleave', () => {
    hideTimer = setTimeout(hide, 500);
  });
  editor.container.addEventListener('mousemove', (e) => {
    if (isEnabled !== undefined && isEnabled() === false) {
      hide();
      return;
    }
    const screenPos = editor.renderer.pixelToScreenCoordinates(e.pageX, e.pageY);
    if (screenPos.row < 0 || screenPos.column < 0) {
      hide();
      return;
    }
    if (tooltip.style.display === 'block') {
      const tooltipRect = tooltip.getBoundingClientRect();
      const mouseX = e.clientX;
      const mouseY = e.clientY;
      const deltaX = Math.max(tooltipRect.left - mouseX, 0, mouseX - tooltipRect.right);
      const deltaY = Math.max(tooltipRect.top - mouseY, 0, mouseY - tooltipRect.bottom);
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      if (distance > 15) {
        hide();
      }
      return;
    }
    // The rounded screen column names the caret gap nearest the pointer, which
    // is already the next character on the right half of a glyph: the floored
    // column names the character the pointer actually covers.
    const {session, renderer} = editor;
    const screenColumn = Math.floor(screenPos.offsetX / renderer.characterWidth);
    let tsPos;
    if (screenPos.row < session.getScreenLength()) {
      const docPos = session.screenToDocumentPosition(screenPos.row, screenColumn);
      tsPos = offsetUnderPointer(files[fileName], docPos.row, docPos.column);
    }
    if (tsPos === undefined) {
      // Empty space right of a line or below the code covers no token.
      cancelRest();
      return;
    }
    const {spanStart, spanEnd} = tooltip.dataset;
    if (tsPos >= Number(spanStart) && tsPos < Number(spanEnd)) {
      return;
    }
    // Every move restarts the rest, so only a resting mouse opens a card.
    cancelRest();
    restTimer = setTimeout(() => {
      restTimer = undefined;
      showAt(tsPos);
    }, hoverRestTime);
  });
  editor.container.addEventListener('mouseout', (e) => {
    // Only start the hide timer when the mouse is not moving to the card.
    const {relatedTarget} = e;
    if (
      relatedTarget !== tooltip &&
      !tooltip.contains(relatedTarget) &&
      !editor.container.contains(relatedTarget)
    ) {
      cancelRest();
      hideTimer = setTimeout(hide, 500);
    }
  });
  // Escape closes the hover card; pinned cards stay until closed.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hide();
    }
  });
  return {hide};
}
