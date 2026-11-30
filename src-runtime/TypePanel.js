import {assertMode          } from "./assertMode.js";
import {decodeBase64        } from "./decodeBase64.js";
import {encodeBase64        } from "./encodeBase64.js";
import {options             } from "./options.js";
import {reportedKeys        } from "./reportedKeys.js";
import {isUiEvent           } from "./rti-messages/isUiEvent.js";
import {panelMessageKey     } from "./rti-messages/panelMessageKey.js";
import {applyRepeatDelta    } from "./rti-messages/applyRepeatDelta.js";
import {findLogEntry        } from "./rti-messages/findLogEntry.js";
import {repeatTickCount     } from "./rti-messages/repeatTickCount.js";
import {evictLogOverflow    } from "./rti-messages/evictLogOverflow.js";
import {latestEntriesByKey  } from "./rti-messages/latestEntriesByKey.js";
import {readRowHits         } from "./rti-messages/readRowHits.js";
import {refoldLogEntries    } from "./rti-messages/refoldLogEntries.js";
import {upsertLogEntry      } from "./rti-messages/upsertLogEntry.js";
import {dispatchUiAction    } from "./rti-messages/dispatchUiAction.js";
import {fanoutToTargets     } from "./cross-context/fanoutToTargets.js";
import {workerSettingMessage} from "./rti-messages/workerSettingMessage.js";
import {captureStackLines   } from "./captureStack.js";
import {createTable         } from "./warnedTable.js";
import {commitLabel         } from "./commitLabel.js";
import {createTableHead     } from "./createTableHead.js";
import {warnedSortKey       } from "./warnedSortKey.js";
import {stringifyValue      } from "./stringifyValue.js";
import {RTI_INFO            } from "./version.js";
import {formatCompare       } from "./formatCompare.js";
import {compareText         } from "./compareText.js";
import {copyText            } from "./copyText.js";
import {logFilename         } from "./logFilename.js";
import {collectFailPaths, explainMismatch} from "./explainMismatch.js";
import {isElementValue} from "./isElementValue.js";
import {buildTypeTree } from "./typeTree.js";
import {Warning, renderActualValue, renderCellValue} from "./Warning.js";
import {Div, Span, Button, Input, Select, Option, H3, Pre, Details, Summary, genJsx, Table, Tr, Td, Th} from "./jsx.js";
import {getCheckStats, resetCheckStats} from "./checkStats.js";
/**
 * @typedef {MessageEvent<{action: string}>} MessageEventRTI
 */
/**
 * One floating compare window: the elements a compare view reads back
 * (panel root, title bar, maximize toggle) plus its minimized flag.
 * @typedef {object} CompareWin
 * @property {HTMLDivElement} el - Panel root.
 * @property {HTMLDivElement} titlebar - Title bar.
 * @property {HTMLButtonElement} btnMax - Maximize toggle.
 * @property {boolean} minimized - Minimized flag.
 */
/**
 * Refreshes a warning row with the latest failure. Rows are keyed by
 * `loc-name`, so one row absorbs every call site hit: value, expect,
 * message and strings must ALL follow the latest error, otherwise the
 * modal explains one call's value with another call's type.
 * @param {import('./Warning.js').Warning} warnObj - The row to refresh.
 * @param {object} error - The latest failure.
 * @param {*} error.value - The latest wrong value.
 * @param {*} error.expect - The latest expected type.
 * @param {string} error.msg - The latest short message.
 * @param {string[]} error.strings - The latest validator messages.
 */
function refreshWarning(warnObj, {value, expect, msg, strings}) {
  // The value may change and we only show the latest wrong value.
  warnObj.value = value;
  // Same for the expected type: template inference re-substitutes per call,
  // so a stale expect contradicts the fresh value.
  warnObj.expect = expect;
  // Message may change aswell, especially after loading state.
  warnObj.msg = msg;
  warnObj.detailStrings = [...strings];
  // Fresh content means not copied yet: a stale green mark would lie.
  warnObj.unmarkCopied?.();
}
const Style = genJsx('style');
const Label = genJsx('label');
/**
 * @param {HTMLDivElement} div - The <div>.
 */
function niceDiv(div) {
  div.style.border = "1px solid #0058e6";
  div.style.margin = "10px";
  div.style.padding = "0px";
  div.style.textAlign = "left";
  div.style.lineHeight = "25px";
  div.style.backgroundColor = "#F3F3F3";
  div.style.borderRadius = "8px 8px 4px 4px";
  div.style.overflow = "visible";
  div.style.position = "relative";
  div.style.minWidth = "320px";
  div.style.minHeight = "120px";
  // Viewport caps (not 70vh): with a full table the window already sat at the
  // old cap, so south-resizing visibly did nothing. The body scrolls instead.
  div.style.maxWidth = "calc(100vw - 20px)";
  div.style.maxHeight = "calc(100vh - 20px)";
  div.style.width = "640px";
  div.style.boxShadow = "2px 2px 8px rgba(0, 0, 0, 0.3)";
  // Flex column so the warning table (`rti-body`) grows/shrinks with the
  // window when resizing instead of being stuck at a fixed max-height.
  div.style.display = "flex";
  div.style.flexDirection = "column";
  const rule = Style(
    {},
    /* css */ `
    .rti tr:nth-child(even) {
      background-color: #ccc;
    }
    .rti {
      color: black;
    }
    .rti .value {
      max-width: 15vw;
      text-wrap: nowrap;
      overflow: hidden;
    }
    .rti .desc {
      max-width: 20vw;
      overflow: hidden;
    }
    .rti td {
      word-break: break-all;
      max-width: 200px;
      width: min-content;
    }
    .rti-toolbar {
      user-select: none;
      padding: 6px 8px;
      flex: none;
      position: relative;
    }
    .rti-toolbar button {
      margin: 0 4px 4px 0;
    }
    .rti-menu-btn {
      float: right;
      font-weight: bold;
    }
    .rti-menu {
      position: absolute;
      top: 100%;
      right: 0;
      z-index: 20;
      background: white;
      color: black;
      border: 1px solid #888;
      border-radius: 4px;
      box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.3);
      padding: 6px 10px;
      min-width: 210px;
    }
    .rti-titlebar {
      cursor: move;
      user-select: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 3px 4px 3px 8px;
      background: linear-gradient(to bottom, #3d95ff 0%, #0058e6 100%);
      color: white;
      font-weight: bold;
      border-radius: 6px 6px 0 0;
      flex: none;
    }
    .rti-title {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 13px;
    }
    .rti-titlebar.rti-inactive {
      background: linear-gradient(to bottom, #b8c7e8 0%, #7f8ba3 100%);
      color: #f0f0f0;
    }
    .rti-caption {
      display: flex;
      gap: 2px;
      align-items: center;
    }
    .rti-caption button {
      cursor: pointer;
      width: 22px;
      height: 20px;
      line-height: 1;
      padding: 0;
      font-weight: bold;
    }
    .rti-caption button.rti-wide {
      width: auto;
      padding: 0 6px;
      font-weight: normal;
    }
    button.rti-copied {
      background-color: #2e9e4f;
      color: white;
    }
    .rti-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      padding: 0 8px 8px 8px;
      border-radius: 0 0 4px 4px;
    }
    .rti-body table {
      width: 100%;
    }
    .rti-checks {
      margin-top: 8px;
    }
    .rti-checks-head {
      display: flex;
      gap: 6px;
      align-items: center;
      font-size: 11px;
      font-weight: bold;
      padding-bottom: 2px;
    }
    .rti-checks table {
      font-size: 10px;
      text-align: left;
    }
    .rti-checks-table th[data-sort] {
      cursor: pointer;
      white-space: nowrap;
    }
    .rti-errors-table th[data-sort] {
      cursor: pointer;
      white-space: nowrap;
    }
    .rti-checks-loc-detail td {
      background: #f4f6fa;
    }
    .rti-checks-loc-detail pre {
      font-size: 9px;
      max-height: 140px;
      overflow: auto;
      white-space: pre-wrap;
      border: 1px solid #ccd4e0;
      border-radius: 3px;
      margin: 2px 0;
      padding: 4px 6px;
    }
    .rti-all {
      overflow: unset;
    }
    .rti-handle {
      position: absolute;
      z-index: 5;
    }
    /* Grips sit OUTSIDE the window frame (negative offsets): inside grips
       overlay the body's scrollbars, leaving only a few pixels grabbable. */
    .rti-handle-e {
      cursor: e-resize;
      top: 8px;
      right: -8px;
      width: 8px;
      bottom: 8px;
    }
    .rti-handle-w {
      cursor: w-resize;
      top: 8px;
      left: -8px;
      width: 8px;
      bottom: 8px;
    }
    .rti-handle-s {
      cursor: s-resize;
      left: 8px;
      right: 8px;
      bottom: -8px;
      height: 8px;
    }
    .rti-handle-n {
      cursor: n-resize;
      left: 8px;
      right: 8px;
      top: -5px;
      height: 5px;
    }
    .rti-handle-se {
      cursor: se-resize;
      right: -14px;
      bottom: -14px;
      width: 14px;
      height: 14px;
      z-index: 6;
    }
    .rti-handle-sw {
      cursor: sw-resize;
      left: -14px;
      bottom: -14px;
      width: 14px;
      height: 14px;
      z-index: 6;
    }
    .rti-handle-ne {
      cursor: ne-resize;
      right: -10px;
      top: -10px;
      width: 10px;
      height: 10px;
      z-index: 6;
    }
    .rti-handle-nw {
      cursor: nw-resize;
      left: -10px;
      top: -10px;
      width: 10px;
      height: 10px;
      z-index: 6;
    }
    .rti-popped .rti-handle {
      display: none;
    }
    /* Maximized windows fill the viewport: square corners and no grips
       (dragging and resizing are disabled until restored). */
    .rti-maximized {
      border-radius: 0 !important;
    }
    .rti-maximized .rti-titlebar {
      border-radius: 0 !important;
    }
    .rti-maximized .rti-handle {
      display: none;
    }
    .rti-popped {
      left: 0 !important;
      top: 0 !important;
      right: auto !important;
      bottom: auto !important;
      width: 100% !important;
      position: static !important;
      margin: 0 !important;
    }
    .rti-popped .rti {
      width: 100% !important;
      max-width: none !important;
      max-height: none !important;
      height: 100vh !important;
      margin: 0 !important;
      border-radius: 0 !important;
    }
    .rti-popped .rti-titlebar {
      border-radius: 0 !important;
    }
    .rti-popped .rti-body {
      max-height: calc(100vh - 110px) !important;
    }
    .rti-taskbar {
      position: fixed;
      left: 0;
      bottom: 0;
      z-index: 10001;
      display: flex;
      gap: 4px;
      align-items: center;
      padding: 3px 6px;
      background: linear-gradient(to bottom, #3d95ff 0%, #0058e6 100%);
      color: white;
      border: 1px solid #0058e6;
      border-radius: 0 6px 0 0;
      font-size: 12px;
      line-height: 20px;
    }
    .rti-taskbar button {
      cursor: pointer;
      font-weight: bold;
    }
    .rti-taskbar-entry {
      background: rgba(255, 255, 255, 0.25);
      color: white;
      border: 1px solid rgba(255, 255, 255, 0.55);
      border-radius: 3px;
    }
    .rti-taskbar-active {
      background: #ffffff;
      color: #003399;
    }
    .rti-setting-row {
      display: flex;
      gap: 6px;
      align-items: center;
      padding: 2px 0;
      white-space: nowrap;
    }
    .rti-setting-row input[type='number'] {
      width: 9ch;
      flex: none;
    }
    .rti-build-row {
      border-bottom: 1px solid #ccd4e0;
      margin-bottom: 2px;
      padding-bottom: 4px;
    }
    .rti-build {
      font-size: 11px;
      color: #333;
      white-space: normal;
    }
    .rti-compare-win {
      position: fixed;
      display: flex;
      flex-direction: column;
      border: 1px solid #0058e6;
      border-radius: 8px 8px 4px 4px;
      background: #F3F3F3;
      color: black;
      box-shadow: 3px 3px 12px rgba(0, 0, 0, 0.4);
      width: min(92vw, 760px);
      max-height: 85vh;
      /* Visible so the outside resize grips are not clipped away. */
      overflow: visible;
    }
    .rti-compare-win .rti-titlebar {
      border-radius: 6px 6px 0 0;
      flex: none;
    }
    .rti-compare-body {
      overflow: auto;
      padding: 4px 16px 16px 16px;
      border-radius: 0 0 4px 4px;
    }
    .rti-stats-win {
      position: fixed;
      display: flex;
      flex-direction: column;
      border: 1px solid #0058e6;
      border-radius: 8px 8px 4px 4px;
      background: #F3F3F3;
      color: black;
      box-shadow: 3px 3px 12px rgba(0, 0, 0, 0.4);
      max-height: 85vh;
      overflow: visible;
    }
    .rti-stats-win .rti-titlebar {
      border-radius: 6px 6px 0 0;
      flex: none;
    }
    .rti-stats-win .rti-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      padding: 0 8px 8px 8px;
    }
    .rti-compare {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .rti-compare pre {
      background: #eee;
      padding: 10px;
      overflow: auto;
      font-size: 12px;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .rti-expect summary {
      cursor: pointer;
      color: #0645ad;
    }
    .rti-finding {
      border-left: 3px solid #888;
      padding: 4px 8px;
      margin: 6px 0;
      background: #fafafa;
    }
    .rti-finding-missing {
      border-left-color: #d00;
    }
    .rti-finding-wrong, .rti-finding-not-object {
      border-left-color: #e80;
    }
    .rti-finding-union {
      border-left-color: #05e;
    }
    .rti-finding-extra {
      border-left-color: #888;
    }
    .rti-finding-info {
      border-left-color: #aaa;
      background: #f5f5f5;
    }
    .rti-path {
      font-family: monospace;
      font-weight: bold;
    }
    .rti-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: bold;
      border-radius: 3px;
      padding: 0 5px;
      margin-right: 6px;
      background: #ddd;
    }
    .rti-fix {
      color: #060;
    }
    .rti-tree details {
      margin-left: 14px;
    }
    .rti-tree summary {
      cursor: pointer;
    }
    .rti-line {
      margin: 4px 0;
      display: flex;
      justify-content: flex-start;
    }
    .rti-line summary {
      cursor: pointer;
    }
    .rti-key {
      color: #a91479;
      font-weight: bold;
      margin-right: 4px;
      margin-left: 4px;
    }
    .rti-type {
      color: #a91479;
      font-weight: bold;
      margin-right: 4px;
      margin-left: 4px;
    }
    .rti-number {
      color: #132bff;
    }
    .rti-boolean {
      color: #0d5483;
    }
    .rti-string {
      color: #fd5246;
    }
    .rti-size {
      margin-right: 4px;
      margin-left: 4px;
    }
    .rti-separator {
      color: rgba(0, 0, 0, 0.829);
      font-weight: bold;
      padding-right: 2px;
    }
    .rti-more {
      cursor: pointer;
      color: #0645ad;
      margin: 4px 0 4px 4px;
    }
    .rti-pass {
      color: #060;
      font-weight: bold;
    }
    .rti-fail {
      color: #d00;
      font-weight: bold;
    }
    .rti-warn {
      color: #b06000;
      font-weight: bold;
    }
    .rti-fail-hit {
      background-color: hotpink;
      border-radius: 3px;
    }
    .rti-kind {
      display: inline-block;
      font-size: 11px;
      border-radius: 3px;
      padding: 0 5px;
      margin: 0 6px;
      background: #dde7ff;
    }
    .rti-chip {
      display: inline-block;
      font-family: monospace;
      border: 1px solid #888;
      border-radius: 3px;
      padding: 0 5px;
      margin: 1px 2px;
      background: white;
    }
    .rti-chip-ok {
      background: #dfd;
      border-color: #060;
    }
    .rti-chip-bad {
      background: #fdd;
      border-color: #d00;
    }
    .rti-entered {
      display: inline-block;
      font-size: 11px;
      font-weight: bold;
      border-radius: 3px;
      padding: 0 5px;
      margin-left: 6px;
      background: #dfd;
    }
    .rti-skipped {
      display: inline-block;
      font-size: 11px;
      border-radius: 3px;
      padding: 0 5px;
      margin-left: 6px;
      background: #eee;
      color: #666;
    }
    .rti-optional {
      display: inline-block;
      font-size: 11px;
      border-radius: 3px;
      padding: 0 5px;
      margin-left: 6px;
      background: #dfd;
    }
    .rti-dimmed {
      opacity: 0.55;
    }
  `,
  );
  div.classList.add('rti');
  document.head.appendChild(rule);
}
/**
 * Column metadata of the check stats table, in render order. Headers
 * sort on click (by `id`, so hiding columns cannot misalign anything)
 * and explain their column on hover, so every number is both explorable
 * and accountable. The three skipping columns only render while
 * `windowedChecks` is on: Skipped counts window rides (checks not run
 * because the map rode its rescan window, which requires 100ms of prior
 * scan spend by construction), while Suppressed counts host-suppressed
 * checks (`ignoredChecks`) that never validate and never accrue time.
 * The split keeps the spend invariant readable: a ride implies prior
 * measured cost, a suppression never does.
 * @type {{id: string, head: string, title: string, windowed?: boolean, get: (row: object) => (string|number)}[]}
 */
const CHECKS_COLS = [
  {
    id: 'loc',
    head: 'Loc',
    title: 'Call site plus parameter name: one row per checked argument. Click a row to see the call stack captured for it.',
    get: (row) => row.loc,
  },
  {
    id: 'checks',
    head: 'Checks',
    title: 'Validations of this one parameter: one per call. A 2-parameter method records 2 rows, 1 check each per call.',
    get: (row) => row.checks,
  },
  {
    id: 'skipped',
    head: 'Skipped',
    title: 'Map checks skipped by riding the rescan window: the map was unchanged and had earned its scan spend (100ms default).',
    windowed: true,
    get: (row) => row.rides,
  },
  {
    id: 'suppressed',
    head: 'Suppressed',
    title: 'Checks the host suppressed via ignoredChecks: never validated, never timed, no spend implied.',
    windowed: true,
    get: (row) => row.skips,
  },
  {
    id: 'skipPct',
    head: 'Skipped %',
    title: 'Share of map checks skipped by riding the rescan window instead of scanning. The dash means no map checks ran here.',
    windowed: true,
    get: (row) => skipRatio(row),
  },
  {
    id: 'kind',
    head: 'Kind',
    title: 'Which container this parameter walked: map, set, array or object. The dash means no container walk ran here.',
    get: (row) => containerKinds(row),
  },
  {
    id: 'scans',
    head: 'Walks',
    title: 'Full container walks that actually ran over every entry or key. One parameter walks one kind; mixed kinds add up here.',
    get: (row) => containerWalks(row),
  },
  {
    id: 'scanMs',
    head: 'Walk time',
    title: 'Total wall time in container walks. 0us means below what the clock can see, not broken; the slowest column bounds it.',
    get: (row) => containerWalkMs(row),
  },
  {
    id: 'maxScanMs',
    head: 'Slowest walk',
    title: 'Slowest single container walk.',
    get: (row) => slowestWalkMs(row),
  },
  {
    id: 'checkMs',
    head: 'Check time',
    title: 'Total wall time checking this call site, container walks included. Never below the sum of the kind columns.',
    get: (row) => row.checkMs,
  },
  {
    id: 'maxCheckMs',
    head: 'Slowest check',
    title: 'Slowest single check.',
    get: (row) => row.maxCheckMs,
  },
];
/**
 * Which containers a row walked, in fixed order. One parameter walks one
 * kind, so this is usually a single name; union retries can mix kinds on
 * one row and then they all show. Keyed off walk counts, not times, so a
 * walk that ran below clock resolution still names its kind.
 * @param {import('./checkStats.js').CheckStatsRow} row - Stats row.
 * @returns {string} Kind names joined with '+', or a dash when nothing walked.
 */
function containerKinds(row) {
  const kinds = [];
  if (row.scans > 0) {
    kinds.push('map');
  }
  if (row.setWalks > 0) {
    kinds.push('set');
  }
  if (row.arrayWalks > 0) {
    kinds.push('array');
  }
  if (row.objectWalks > 0) {
    kinds.push('object');
  }
  return kinds.length === 0 ? '—' : kinds.join('+');
}
/**
 * Total container walks on a row, across every kind.
 * @param {import('./checkStats.js').CheckStatsRow} row - Stats row.
 * @returns {number} Walk count.
 */
function containerWalks(row) {
  return row.scans + row.setWalks + row.arrayWalks + row.objectWalks;
}
/**
 * Total container walk time on a row, across every kind.
 * @param {import('./checkStats.js').CheckStatsRow} row - Stats row.
 * @returns {number} Milliseconds.
 */
function containerWalkMs(row) {
  return row.scanMs + row.setMs + row.arrayMs + row.objectMs;
}
/**
 * Slowest single container walk on a row, across every kind.
 * @param {import('./checkStats.js').CheckStatsRow} row - Stats row.
 * @returns {number} Milliseconds.
 */
function slowestWalkMs(row) {
  return Math.max(row.maxScanMs, row.maxSetMs, row.maxArrayMs, row.maxObjectMs);
}
/**
 * Sort key of the Skipped % column: window rides over all map outcomes
 * (rides plus scans), or -1 when a row has no map activity at all, so
 * activity-free rows sink below every real ratio instead of dividing by
 * zero. Host-suppressed checks never enter here: they imply no spend.
 * @param {import('./checkStats.js').CheckStatsRow} row - Stats row.
 * @returns {number} Ride share in [0, 1], or -1 without map activity.
 */
function skipRatio(row) {
  return row.rides + row.scans === 0 ? -1 : row.rides / (row.rides + row.scans);
}
/**
 * Builds the (empty) check stats table: a header row only, rows stream in
 * via `updateCheckStats`. Columns come from `CHECKS_COLS`, so headers,
 * tooltips and sort keys cannot drift apart. Returns null outside a DOM,
 * like `createTable`.
 * @returns {*} The table node, or null.
 */
function createChecksTable() {
  if (typeof document === 'undefined') {
    return null;
  }
  return Table({
    className: 'rti-checks-table',
  }, Tr({}));
}
/**
 * Columns to render right now: everything, minus the two windowing
 * columns while `windowedChecks` is off (their zeros would only confuse).
 * @returns {object[]} Visible column metadata.
 */
function visibleCheckCols() {
  return CHECKS_COLS.filter((col) => !col.windowed || options.windowedChecks);
}
/**
 * Sortable columns of the error table, in render order. Only these carry
 * a sort id: action columns (Hide, Debug, Inspect) and the rendered
 * Expect/Value trees have no meaningful key order, so they stay unsorted
 * instead of promising a sort they cannot keep.
 * @type {{id: string, head: string}[]}
 */
const WARNED_SORT_COLS = [
  {
    id: 'hits',
    head: 'Hits',
  },
  {
    id: 'loc',
    head: 'Loc',
  },
  {
    id: 'name',
    head: 'Name',
  },
  {
    id: 'expect',
    head: 'Expect',
  },
  {
    id: 'value',
    head: 'Value',
  },
  {
    id: 'message',
    head: 'Message',
  },
];
/**
 * Pre-maximize inline geometry per window element: the shared maximize
 * core stashes here, so every window (panel, stats, compare) restores
 * exactly what it had without each keeping its own stash field.
 * @type {WeakMap<HTMLElement, object>}
 */
const maxGeoStore = new WeakMap();
/**
 * Maximizes a window to fill the viewport, or restores its stashed
 * size/position when already maximized. The one piece of window chrome
 * every window shares: panel, stats and compare all delegate here, so a
 * new window cannot forget maximize (or restore it wrong). Callers keep
 * only their own extras around it (container positioning, focus).
 * Minimized windows must be restored before toggling; the helper does
 * not second-guess the caller's visibility state.
 * @param {HTMLElement} el - The window element to maximize or restore.
 * @param {*} [btn] - Caption button whose glyph flips between maximize/restore.
 * @returns {boolean} True when the window is maximized now.
 */
function toggleWindowMaximize(el, btn) {
  if (el.dataset.maximized === 'true') {
    const saved = maxGeoStore.get(el);
    if (saved) {
      Object.assign(el.style, saved);
    }
    maxGeoStore.delete(el);
    delete el.dataset.maximized;
    el.classList.remove('rti-maximized');
    if (btn) {
      btn.textContent = '□';
      btn.title = 'Maximize';
    }
    return false;
  }
  maxGeoStore.set(
    el,
    {
      left: el.style.left,
      top: el.style.top,
      width: el.style.width,
      height: el.style.height,
      maxWidth: el.style.maxWidth,
      maxHeight: el.style.maxHeight,
    },
  );
  el.dataset.maximized = 'true';
  el.classList.add('rti-maximized');
  el.style.left = '8px';
  el.style.top = '8px';
  el.style.width = 'calc(100vw - 16px)';
  el.style.height = 'calc(100vh - 16px)';
  el.style.maxWidth = 'none';
  el.style.maxHeight = 'none';
  if (btn) {
    btn.textContent = '❐';
    btn.title = 'Restore';
  }
  return true;
}
function isEnabled() {
  const tmp = localStorage.getItem('rti-enabled');
  return tmp === null || tmp === 'true';
}
function isStrictNullChecks() {
  const tmp = localStorage.getItem('rti-strict-null-checks');
  return tmp === null || tmp === 'true';
}
function isCheckInfinity() {
  const tmp = localStorage.getItem('rti-check-infinity');
  return tmp === null || tmp === 'true';
}
function isWindowedChecks() {
  const tmp = localStorage.getItem('rti-windowed-checks');
  // No stored choice keeps the current option value, so an engine
  // bootstrap `setOptions({windowedChecks: true})` survives panel loads.
  return tmp === null ? options.windowedChecks === true : tmp === 'true';
}
/**
 * Reads a numeric knob back from storage with the code value it was set
 * against. Stored as `value|base`: `base` is the `options` value the
 * panel saw when the user last touched the knob. At load the stored
 * value wins only when the code value still matches that base; a moved
 * code default (engine `setOptions` changed) means the tuning targeted
 * an old world, so the code value wins and the storage is repaired. A
 * legacy bare number (written before stamping) never matches a base and
 * heals the same way, which is exactly how a stale pre-tune value stops
 * clobbering a fresh code default.
 * @param {string} key - Storage key, e.g. `rti-window-cap`.
 * @param {number} codeValue - Live `options` value (code authority).
 * @param {(n: number) => boolean} valid - Range check for the stored value.
 * @returns {number} Stored value when it still applies, else the code value.
 * @example
 * localStorage.setItem('rti-window-cap', '256|1024');
 * storedNumberKnob('rti-window-cap', 1024, (n) => n >= 1); // 256
 */
function storedNumberKnob(key, codeValue, valid) {
  const tmp = localStorage.getItem(key);
  if (tmp === null) {
    return codeValue;
  }
  const pipe = tmp.indexOf('|');
  if (pipe === -1) {
    // Legacy unstamped value: cannot prove it still applies, so the
    // code value wins and the stale entry is repaired on next write.
    return codeValue;
  }
  const n = Number(tmp.slice(0, pipe));
  const base = Number(tmp.slice(pipe + 1));
  if (!Number.isFinite(n) || !valid(n) || base !== codeValue) {
    return codeValue;
  }
  return n;
}
/**
 * Persists a numeric knob the user just touched, stamped with the code
 * value it overrides so a later code change can tell the tuning stale.
 * @param {string} key - Storage key, e.g. `rti-window-cap`.
 * @param {number} value - User chosen value.
 * @param {number} codeValue - Live `options` value being overridden.
 * @returns {void}
 * @example
 * rememberNumberKnob('rti-window-cap', 256, 1024);
 * localStorage.getItem('rti-window-cap'); // '256|1024'
 */
function rememberNumberKnob(key, value, codeValue) {
  localStorage.setItem(key, `${value}|${codeValue}`);
}
function storedMapCheckWindowCap() {
  return storedNumberKnob('rti-window-cap', options.mapCheckWindowCap, (n) => n >= 1);
}
function storedMapCheckWindowMinTotalMs() {
  return storedNumberKnob('rti-window-min-total-ms', options.mapCheckWindowMinTotalMs, (n) => n >= 0);
}
function storedMaxEventLogSize() {
  return storedNumberKnob('rti-log-size', 1000, (n) => n >= 1);
}
function isCheckStats() {
  const tmp = localStorage.getItem('rti-check-stats');
  return tmp === null ? options.checkStats === true : tmp === 'true';
}
/**
 * Asserts a panel start position, falling back to the default corner.
 * @param {unknown} value - Candidate position.
 * @returns {'bottom-right'|'bottom-left'|'top-right'|'top-left'|'center'} Valid position.
 */
function assertPanelPosition(value) {
  if (value === 'bottom-left' || value === 'top-right' || value === 'top-left' || value === 'center') {
    return value;
  }
  return 'bottom-right';
}
/**
 * Validated start corner for a fresh panel (`rti-panel-position`).
 * @returns {'bottom-right'|'bottom-left'|'top-right'|'top-left'|'center'} Start position.
 */
function isPanelPosition() {
  return assertPanelPosition(localStorage.getItem('rti-panel-position'));
}
class TypePanel {
  /** @type {HTMLDivElement | null} */
  static divAll = null;
  /** @type {TypePanel | null} */
  static instance = null;
  /** Views already carrying the shrink-revive listener (main + pop-outs). */
  static viewportClampedViews = new Set();
  /** Views already carrying the bfcache-restore listener (main + pop-outs). */
  static pageshowViews = new Set();
  /** @type {HTMLDivElement} */
  div;
  /** @type {HTMLInputElement} */
  inputEnable;
  /** @type {HTMLInputElement} */
  inputStrict;
  /** @type {HTMLInputElement} */
  inputInfinity;
  /** @type {HTMLSpanElement} */
  spanErrors;
  /** @type {HTMLSpanElement} */
  span;
  /** @type {HTMLSpanElement} */
  spanStrict;
  /** @type {HTMLSpanElement} */
  spanInfinity;
  /** @type {HTMLSelectElement} */
  select;
  /** @type {HTMLOptionElement} */
  option_spam;
  /** @type {HTMLOptionElement} */
  option_once;
  /** @type {HTMLOptionElement} */
  option_never;
  /** @type {HTMLButtonElement} */
  buttonHide;
  /** @type {HTMLButtonElement} */
  buttonLoadState;
  /** @type {HTMLButtonElement} */
  buttonSaveState;
  /** @type {HTMLButtonElement} */
  buttonResetStorage;
  /** @type {HTMLButtonElement} */
  buttonClear;
  /** @type {HTMLButtonElement} */
  buttonDownloadLog;
  /** @type {HTMLButtonElement} */
  buttonPopout;
  /** @type {HTMLButtonElement} */
  buttonMaximize;
  /** @type {HTMLDivElement} */
  titlebar;
  /** @type {HTMLSpanElement} */
  titleText;
  /** @type {HTMLDivElement} */
  toolbar;
  /** @type {HTMLButtonElement} */
  menuButton;
  /** @type {HTMLDivElement} */
  menu;
  /** @type {((e: Event) => void) | null} */
  menuCloser = null;
  /** @type {HTMLDivElement} */
  body;
  /** @type {HTMLDivElement} */
  taskbar;
  /** @type {HTMLButtonElement} */
  taskbarRti;
  /** @type {HTMLDivElement} */
  taskbarWins;
  /** @type {string | null} */
  poppedDivAllCss = null;
  /** @type {string | null} */
  poppedDivCss = null;
  /** @type {string | null} */
  poppedTitleCss = null;
  /** @type {string | null} */
  poppedBodyCss = null;
  /** @type {Window | null} */
  popoutWin = null;
  /** @type {object | null} */
  panelMaxGeo = null;
  /** @type {Map<string, CompareWin>} */
  compareWins = new Map();
  /** @type {string[]} */
  compareFocus = [];
  winZ = 10002;
  winSeq = 0;
  /** @type {Set<Document>} */
  escDocs = new Set();
  /** @type {boolean} */
  attachQueued = false;
  /** @type {boolean} */
  positionRestored = false;
  /** @type {Set<Document>} */
  focusDocs = new Set();
  warnedTable;
  /** @type {Record<string, import('./Warning.js').Warning>} */
  warnings = {};
  /** Sort state of the error table: null keeps arrival order. */
  warnedSort = null;
  /** @type {object[]} */
  eventLog = [];
  /** @type {number} Full reports the panel received this session, including evicted ones. */
  loggedReports = 0;
  /** @type {Map<string, object>} */
  latestLogByKey = new Map();
  maxEventLogSize = storedMaxEventLogSize();
  maxStackFrames = 20;
  /**
   * How the downloaded log folds same-key full reports: `one` keeps a
   * single entry per check with the latest failure, `values` keeps one
   * entry per distinct value a check failed with, `full` logs every report
   * unfolded. Panel-local only (no worker traffic depends on it): the
   * Download button shows it, a settings-menu select switches it.
   * @type {'one'|'values'|'full'}
   */
  logMode = 'one';
  /**
   * Last message object delivered: the same object twice means two listeners
   * on one target (e.g. a host forwarding `parent` when `parent === window`),
   * never two genuine failures — `postMessage` clones per call.
   * @type {object|null}
   */
  lastEvent = null;
  /** @type {boolean} */
  warnedDuplicate = false;
  constructor() {
    // Single panel by design (one shared wrapper, one message stream):
    // re-evaluating `new TypePanel()` (REPL Shift-Enter, or a second entry
    // chunk on the same page) refreshes and reveals the existing panel
    // instead of stacking dead twins whose identical windows made clicks
    // appear to do nothing. The hand-back is unconditional on purpose: entry
    // chunks evaluate before `DOMContentLoaded`, so a connectedness check
    // here would miss a panel whose body append is still scheduled and
    // build a twin. A detached wrapper (closed pop-out, wiped body,
    // replaced root) is a corpse, so the attach step re-appends it instead
    // of handing back dead nodes nobody can see.
    if (TypePanel.instance) {
      TypePanel.instance.reattachStranded();
      TypePanel.instance.ensureAttached();
      TypePanel.instance.clear();
      TypePanel.instance.show();
      // Singleton hand-back: returning an object overrides `this` by design.
      // eslint-disable-next-line no-constructor-return
      return TypePanel.instance;
    }
    if (TypePanel.divAll && !TypePanel.divAll.isConnected) {
      TypePanel.divAll.remove();
      TypePanel.divAll = null;
    }
    TypePanel.instance = this;
    // Shrink-revive: viewport resizes (docked devtools, unplugged monitor)
    // re-clamp every window back on-screen. Pop-out views wire in ensureFocus.
    this.ensureViewportClamp(typeof window === 'undefined' ? null : window);
    // UI IS THE SOURCE-OF-TRUTH: build nodes declaratively, read `checked`/
    // `value`/children straight off the DOM, never mirror them in JS state.
    // (Sizing/positioning lives in `niceDiv` + saved geometry, not here.)
    this.div = Div({});
    this.inputEnable = Input({
      type: 'checkbox',
      checked: isEnabled(),
      onchange: () => {
        if (this.inputEnable.checked) {
          this.enableTypeChecking();
        } else {
          this.disableTypeChecking();
        }
      },
    });
    this.inputStrict = Input({
      type: 'checkbox',
      checked: isStrictNullChecks(),
      onchange: () => {
        options.strictNullChecks = this.inputStrict.checked;
        localStorage.setItem('rti-strict-null-checks', String(this.inputStrict.checked));
        this.sendStrictStateToWorker();
      },
    });
    this.inputInfinity = Input({
      type: 'checkbox',
      checked: isCheckInfinity(),
      onchange: () => {
        options.checkInfinity = this.inputInfinity.checked;
        localStorage.setItem('rti-check-infinity', String(this.inputInfinity.checked));
        this.sendInfinityStateToWorker();
      },
    });
    this.inputWindowed = Input({
      type: 'checkbox',
      checked: isWindowedChecks(),
      onchange: () => {
        options.windowedChecks = this.inputWindowed.checked;
        localStorage.setItem('rti-windowed-checks', String(this.inputWindowed.checked));
        this.sendWindowedStateToWorker();
        this.updateCheckStats();
      },
    });
    // The constructor runs after engine `setOptions`, so the code
    // values below are already the host's: the inputs display the stored
    // tuning only when it still applies, and every user edit is stamped
    // with the base it overrides. Stale storage never reaches `options`.
    const inputWindowCapBase = options.mapCheckWindowCap;
    const inputWindowMinTotalBase = options.mapCheckWindowMinTotalMs;
    this.inputWindowCap = Input({
      type: 'number',
      value: storedMapCheckWindowCap(),
      min: '1',
      step: '1',
      title: 'Longest rescan window in checks: bounds how long drift can hide',
      onchange: () => {
      // Captured at construction: the code value this session's edits
      // override, so the stored entry records what it was set against.
        const n = Math.floor(Number(this.inputWindowCap.value));
      // Silly input guard: a half typed value ("", "3.7", "-5") must not
      // clobber the live cap; the checkbox styled minimum of 1 mirrors
      // `windowCap()`'s floor in validateMap.
        if (Number.isFinite(n) && n >= 1) {
          options.mapCheckWindowCap = n;
          rememberNumberKnob('rti-window-cap', n, inputWindowCapBase);
          this.sendMapCheckWindowCapToWorker();
        }
        this.updateCheckStats();
      },
    });
    this.inputWindowMinTotal = Input({
      type: 'number',
      value: storedMapCheckWindowMinTotalMs(),
      min: '0',
      step: '10',
      title: 'Scan time budget in ms a map must accumulate before checks may ride windows; 0 rides without any budget',
      onchange: () => {
        const raw = this.inputWindowMinTotal.value.trim();
        const n = Number(raw);
      // Same silly input guard as the cap: half typed values must not
      // clobber the live budget. The empty string check matters extra
      // here because `Number('')` is 0, which would silently turn a
      // field the user is still typing into ride-always windowing. `0`
      // typed on purpose still passes, mirroring `minTotalMs()`'s open
      // fallback.
        if (raw !== '' && Number.isFinite(n) && n >= 0) {
          options.mapCheckWindowMinTotalMs = n;
          rememberNumberKnob('rti-window-min-total-ms', n, inputWindowMinTotalBase);
          this.sendMapCheckWindowMinTotalMsToWorker();
        }
        this.updateCheckStats();
      },
    });
    this.inputCheckStats = Input({
      type: 'checkbox',
      checked: isCheckStats(),
      onchange: () => {
        options.checkStats = this.inputCheckStats.checked;
        localStorage.setItem('rti-check-stats', String(this.inputCheckStats.checked));
        this.sendCheckStatsStateToWorker();
        this.updateCheckStats();
      },
    });
    this.spanErrors = Span({});
    this.span = Span({
      innerText: 'Report mode:',
    });
    this.spanStrict = Span({
      innerText: ' Strict null checks',
    });
    this.spanInfinity = Span({
      innerText: ' Check Infinity',
    });
    this.spanWindowed = Span({
      innerText: ' Windowed checks',
    });
    this.spanWindowCap = Span({
      innerText: ' Window cap',
    });
    this.spanWindowMinTotal = Span({
      innerText: ' Min scan time (ms)',
    });
    this.spanLogSize = Span({
      innerText: ' Log entries',
    });
    this.spanCheckStats = Span({
      innerText: ' Collect check stats',
    });
    this.option_spam = Option({
      text: 'spam',
    });
    this.option_once = Option({
      text: 'once',
    });
    this.option_never = Option({
      text: 'never',
    });
    this.select = Select(
      {
        onchange: () => {
          const {value} = this.select;
          localStorage.setItem('rti-spam-type-reports', value);
          assertMode(value);
          options.mode = value;
        },
      },
      this.option_spam,
      this.option_once,
      this.option_never,
    );
    this.spanPosition = Span({
      innerText: ' Panel start:',
    });
    this.option_pos_bottom_right = Option({
      text: 'bottom-right',
    });
    this.option_pos_bottom_left = Option({
      text: 'bottom-left',
    });
    this.option_pos_top_right = Option({
      text: 'top-right',
    });
    this.option_pos_top_left = Option({
      text: 'top-left',
    });
    this.option_pos_center = Option({
      text: 'center',
    });
    this.selectPosition = Select(
      {
        onchange: () => this.applyChosenPosition(),
      },
      this.option_pos_bottom_right,
      this.option_pos_bottom_left,
      this.option_pos_top_right,
      this.option_pos_top_left,
      this.option_pos_center,
    );
    this.buttonHide = Button({
      textContent: '_',
      title: 'Hide',
      onclick: () => this.hide(),
    });
    this.buttonLoadState = Button({
      textContent: 'Load',
      title: 'Load warning states from the #typepanel URL hash',
      onclick: () => this.loadState(),
    });
    this.buttonSaveState = Button({
      textContent: 'Save',
      title: 'Save warning states into the #typepanel URL hash',
      onclick: () => this.saveState(),
    });
    this.buttonResetStorage = Button({
      textContent: 'RESET',
      title: 'Forget every stored panel setting (all rti-* keys) for a fresh test',
      onclick: () => this.resetStorage(),
    });
    this.buttonClear = Button({
      textContent: 'Clear',
      onclick: () => this.clear(),
    });
    this.buttonDownloadLog = Button({
      textContent: 'Download log',
      onclick: () => this.downloadLog(),
    });
    this.option_log_one = Option({
      text: 'one',
    });
    this.option_log_values = Option({
      text: 'values',
    });
    this.option_log_full = Option({
      text: 'full',
    });
    this.selectLogMode = Select(
      {
        title: 'Log folding: one entry per check, one per distinct value, or every report unfolded',
        onchange: () => this.setLogMode(this.selectLogMode.value),
      },
      this.option_log_one,
      this.option_log_values,
      this.option_log_full,
    );
    this.inputLogSize = Input({
      type: 'number',
      value: String(this.maxEventLogSize),
      min: '1',
      step: '1',
      title: 'Downloaded log entries ceiling: newest entries win, oldest fall out when over cap',
      onchange: () => {
        const n = Math.floor(Number(this.inputLogSize.value));
        if (Number.isFinite(n) && n >= 1) {
          this.maxEventLogSize = n;
          rememberNumberKnob('rti-log-size', n, 1000);
          this.eventLog = refoldLogEntries({
            log: this.eventLog,
            mode: this.logMode,
            maxSize: this.maxEventLogSize,
            hitsByKey: readRowHits(this.warnings),
          });
          this.latestLogByKey = latestEntriesByKey(this.eventLog);
        }
      },
    });
    this.buttonPopout = Button({
      textContent: '⧉',
      title: 'Pop out to own window',
      onclick: () => this.popout(),
    });
    this.buttonMaximize = Button({
      textContent: '□',
      title: 'Maximize',
      onclick: () => this.togglePanelMaximize(),
    });
    this.titleText = Span({
      className: 'rti-title',
      textContent: `Runtime Type Inspector v${RTI_INFO.version}`,
      title: `RTI v${RTI_INFO.version}`,
    });
    this.titlebar = Div(
      {
        className: 'rti-titlebar',
        title: 'Drag to move panel',
      },
      this.titleText,
      Div({
        className: 'rti-caption',
      }, this.buttonHide, this.buttonMaximize, this.buttonPopout),
    );
    // Chrome-style overflow menu: status + frequent actions stay visible,
    // rare configuration lives behind `⋮` and costs zero lines when closed.
    this.menuButton = Button({
      className: 'rti-menu-btn',
      textContent: '⋮',
      title: 'Settings',
      onclick: (e) => {
        e.stopPropagation();
        this.toggleMenu();
      },
    });
    this.menu = Div(
      {
        className: 'rti-menu',
        hidden: true,
        role: 'menu',
      },
      Div(
        {
          className: 'rti-setting-row rti-build-row',
          title: `Built from commit ${RTI_INFO.commit ?? 'unknown'}: ${RTI_INFO.subject ?? 'unstamped source'}`,
        },
        Span({
          className: 'rti-build',
          textContent: `RTI v${RTI_INFO.version} (${commitLabel(RTI_INFO)})`,
        }),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.inputEnable, ' Enabled'),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.span, ' ', this.select),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.spanPosition, ' ', this.selectPosition),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.inputStrict, this.spanStrict),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.inputInfinity, this.spanInfinity),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.inputWindowed, this.spanWindowed),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.spanWindowCap, this.inputWindowCap),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({
          title: 'Scan time budget in ms a map must accumulate before checks may ride windows; 0 rides without any budget',
        }, this.spanWindowMinTotal, this.inputWindowMinTotal),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.inputCheckStats, this.spanCheckStats),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, 'Log folding: ', this.selectLogMode),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        Label({}, this.spanLogSize, this.inputLogSize),
      ),
      Div(
        {
          className: 'rti-setting-row',
        },
        this.buttonResetStorage,
      ),
    );
    this.menu.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') {
          this.toggleMenu(false);
          this.menuButton.focus();
        }
      },
    );
    this.buttonStats = Button({
      textContent: 'Stats',
      title: 'Check stats (hotspots)',
      onclick: () => this.toggleStatsWin(),
    });
    this.toolbar = Div(
      {
        className: 'rti-toolbar',
      },
      this.spanErrors,
      this.buttonClear,
      this.buttonDownloadLog,
      this.buttonLoadState,
      this.buttonSaveState,
      this.buttonStats,
      this.menuButton,
      this.menu,
    );
    this.body = Div({
      className: 'rti-body',
    });
    this.warnedTable = createTable();
    this.applyWarnedSort();
    this.body.append(this.warnedTable);
    // Check stats section: the hotspot table under the warnings. Rows are
    // rebuilt from `getCheckStats()` on demand (button, settings flips,
    // error arrivals), never on a timer, so idle pages stay idle.
    this.buttonResetCheckStats = Button({
      textContent: 'Reset stats',
      title: 'Forget all recorded check statistics',
      onclick: () => {
        resetCheckStats();
        this.hideLocDetail();
        this.updateCheckStats();
      },
    });
    this.buttonRefreshCheckStats = Button({
      textContent: 'Refresh stats',
      title: 'Re-read the latest check statistics',
      onclick: () => this.updateCheckStats(),
    });
    this.checksTable = createChecksTable();
    // Sort state of the stats table: which column, and which direction.
    // Starts on scan time descending, the hotspot view. By column id, so
    // hiding columns cannot misalign it.
    this.checksSort = {
      id: 'scanMs',
      desc: true,
    };
    // Inline call stack: clicking a loc inserts a detail row right under
    // it, so the answer appears where the user looks instead of at the
    // bottom of the window. One open at a time, tracked by loc.
    this.checksDetailLoc = null;
    this.checksHead = Div(
      {
        className: 'rti-checks-head',
      },
      Span({
        innerText: 'Check stats (hotspots by scan cost)',
      }),
      this.buttonRefreshCheckStats,
      this.buttonResetCheckStats,
    );
    this.checksWrap = Div(
      {
        className: 'rti-checks',
      },
      this.checksHead,
      this.checksTable,
    );
    this.statsWin = null;
    this.statsWinHidden = true;
    // Mini taskbar (our stand-in for the missing OS taskbar): the panel is
    // just another entry, and every entry toggles — open minimizes,
    // minimized maximizes. The error count lives in the RTI title.
    this.taskbarRti = Button({
      textContent: 'RTI',
      title: 'Focus RTI panel',
      onclick: () => this.togglePanel(),
    });
    this.taskbarWins = Span({});
    this.taskbar = Div(
      {
        className: 'rti-taskbar',
        style: {
          display: 'none',
        },
      },
      this.taskbarRti,
      this.taskbarWins,
    );
    const {
      inputEnable,
      inputStrict,
      inputInfinity,
      inputWindowed,
      inputWindowCap,
      inputWindowMinTotal,
      inputCheckStats,
      select,
    } = this;
    TypePanel.divAll ??= Div({
      className: 'rti-all',
      style: {
        position: 'fixed',
        bottom: '0px',
        right: '0px',
        zIndex: '10000',
        overflow: 'unset',
      },
    });
    const {divAll} = TypePanel;
    const {div, titlebar, toolbar, body} = this;
    niceDiv(div);
    inputEnable.onchange();
    inputStrict.onchange();
    inputInfinity.onchange();
    inputWindowed.onchange();
    inputWindowCap.onchange();
    inputWindowMinTotal.onchange();
    inputCheckStats.onchange();
    this.setLogMode('one');
    const spamTypeReports = localStorage.getItem('rti-spam-type-reports');
    select.value = options.mode;
    if (spamTypeReports !== null) {
      select.value = spamTypeReports;
    }
    select.onchange(); // set mode in options
    div.append(titlebar, toolbar, body);
    for (const dir of ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']) {
      const handle = Div({
        className: `rti-handle rti-handle-${dir}`,
        dataset: {dir},
      });
      div.append(handle);
      this.makeResizable(handle, dir, this.div, TypePanel.divAll, () => this.saveGeometry());
    }
    divAll.append(div);
    const positionRestored = this.applyGeometry();
    this.positionRestored = positionRestored;
    this.selectPosition.value = options.panelPosition;
    const storedPosition = localStorage.getItem('rti-panel-position');
    if (storedPosition !== null) {
      this.selectPosition.value = storedPosition;
    }
    if (positionRestored) {
      // A persisted drag wins over the start position; still normalize.
      options.panelPosition = assertPanelPosition(this.selectPosition.value);
    } else {
      this.applyChosenPosition();
    }
    this.makeDraggable(
      titlebar,
      divAll,
      () => this.togglePanelMaximize(),
      () => this.div?.dataset?.maximized === 'true',
    );
    this.observeGeometry(div);
    // Body append runs once per panel lifetime, now or on DOMContentLoaded:
    // entry chunks evaluate before the body exists, and second chunks must
    // not schedule a twin append. A wiped body later re-appends through
    // the same path (reattachStranded docks, ensureAttached re-appends).
    this.ensureAttached();
    this.loadState();
    this.updateTaskbarVisibility();
    // In the simplest case RTI sends its errors onto `window` to update UI state.
    // If you start a Worker, you have to attach RTI yourself.
    window.addEventListener(
      'message',
      (e) => {
      // Foreign traffic (analytics, devtools, other libs) posts here too,
      // sometimes without any payload — only `rti`-shaped mail proceeds.
      // console.log("TypePanel Message event", e);
        if (!isUiEvent(e)) {
          return;
        }
        this.handleEvent(e);
      },
    );
    // Fresh panel starts front and active (it is the only thing on screen),
    // so the first RTI taskbar click minimizes instead of no-op fronting.
    this.setActive('panel');
  }
  hide() {
    this.div.style.display = 'none';
    this.updateTaskbarVisibility();
    this.refreshCompareTaskbar();
    this.settleActive();
  }
  /**
   * Appends the panel wrapper and taskbar to the body once the body exists:
   * now when possible, otherwise on the first `DOMContentLoaded`. Later
   * calls only re-append after a body wipe (the corpse case the
   * constructor hand-back used to rebuild for). Never throws: a missing
   * body simply waits for content load.
   */
  ensureAttached() {
    const {divAll} = TypePanel;
    if (divAll?.isConnected) {
      return;
    }
    if (typeof document === 'undefined' || !document.body) {
      return;
    }
    if (document.readyState === 'complete') {
      this.attachNow();
      return;
    }
    if (this.attachQueued) {
      return;
    }
    this.attachQueued = true;
    // add when page is loaded
    document.addEventListener('DOMContentLoaded', () => this.attachNow());
  }
  /**
   * Moves the wrapper, taskbar and stats window into the live body.
   * Appends are moves and the stats window builds once, so repeats are safe.
   */
  attachNow() {
    const {divAll} = TypePanel;
    if (!divAll || typeof document === 'undefined' || !document.body) {
      return;
    }
    document.body.append(divAll);
    document.body.append(this.taskbar);
    this.buildStatsWindow();
    if (this.statsWin) {
      divAll.append(this.statsWin);
      this.statsWin.style.display = 'none';
      this.statsWinHidden = true;
    }
    if (!this.positionRestored) {
      // Center needs layout: re-dock fresh panels once measurable.
      this.applyStartPosition();
    }
  }
  show() {
    this.reattachStranded();
    // Restore the flex column, not the blank default: the panel div carries
    // no class, so clearing to '' falls back to `block`, which silently
    // disables the flex cap the scrollable body depends on — the body then
    // grows to full content height and paints over the page with no
    // scrollbar. `niceDiv` sets the same value at build time; hide/show
    // round-trips through `none` back to it.
    this.div.style.display = 'flex';
    this.updateTaskbarVisibility();
    this.refreshCompareTaskbar();
    this.frontPanel();
  }
  toggleStatsWin() {
    if (!this.statsWin) {
      this.buildStatsWindow();
    }
    if (!this.statsWin) {
      return;
    }
    if (this.statsWinHidden || this.statsWin.style.display === 'none') {
      this.showStatsWin();
    } else {
      this.hideStatsWin();
    }
  }
  showStatsWin() {
    if (!this.statsWin) {
      this.buildStatsWindow();
    }
    if (!this.statsWin) {
      return;
    }
    this.statsWin.style.display = '';
    this.statsWinHidden = false;
    this.updateCheckStats();
    this.frontStatsWin();
    this.updateTaskbarVisibility();
  }
  hideStatsWin() {
    if (this.statsWin) {
      this.statsWin.style.display = 'none';
    }
    this.statsWinHidden = true;
    if (this.activeWindow === 'stats') {
      this.activeWindow = 'panel';
    }
    this.updateTaskbarVisibility();
    this.refreshCompareTaskbar();
  }
  frontStatsWin() {
    if (this.statsWin) {
      this.statsWin.style.zIndex = String(++this.winZ);
      if (this.taskbar) {
        this.taskbar.style.zIndex = String(this.winZ + 1);
      }
      const container = TypePanel.divAll;
      if (container && container.lastElementChild !== this.statsWin) {
        container.append(this.statsWin);
      }
    }
    this.activeWindow = 'stats';
    this.setActive('stats');
    this.refreshCompareTaskbar();
  }
  /**
   * Builds the floating stats window on demand: the same caption row as
   * every other window (`_` hides to the Stats button, `□` maximizes via
   * the shared core, `×` closes), holding the hotspot table, appended to
   * the panel container but hidden until the toolbar Stats button opens
   * it.
   */
  buildStatsWindow() {
    if (this.statsWin) {
      return;
    }
    const btnMin = Button({
      textContent: '_',
      title: 'Hide to the Stats button',
      onclick: () => this.hideStatsWin(),
    });
    const btnMax = Button({
      textContent: '□',
      title: 'Maximize',
      onclick: () => this.toggleStatsMaximize(),
    });
    const closeBtn = Button({
      textContent: '×',
      title: 'Close',
      onclick: () => this.hideStatsWin(),
    });
    const titlebar = Div(
      {
        className: 'rti-titlebar',
        title: 'Drag to move',
      },
      Span({
        className: 'rti-title',
        textContent: 'Check stats',
      }),
      Div({
        className: 'rti-caption',
      }, btnMin, btnMax, closeBtn),
    );
    const el = Div(
      {
        className: 'rti-stats-win',
      },
      titlebar,
      Div({
        className: 'rti-body',
      }, this.checksWrap),
    );
    el.style.width = '620px';
    el.style.height = '380px';
    el.style.top = '60px';
    el.style.left = '60px';
    this.statsWin = el;
    this.statsWinBtnMax = btnMax;
    this.makeDraggable(
      titlebar,
      el,
      () => this.toggleStatsMaximize(),
      () => el.dataset?.maximized === 'true',
    );
    for (const dir of ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']) {
      const handle = Div({
        className: `rti-handle rti-handle-${dir}`,
        dataset: {dir},
      });
      el.append(handle);
      this.makeResizable(handle, dir, el, el, () => {});
    }
  }
  /**
   * Maximizes the stats window via the shared core, or restores it.
   * Focus follows, like the compare windows.
   */
  toggleStatsMaximize() {
    if (!this.statsWin) {
      return;
    }
    toggleWindowMaximize(this.statsWin, this.statsWinBtnMax);
    this.frontStatsWin();
  }
  /**
   * Taskbar entry for the panel: hidden shows it, inactive fronts it,
   * active minimizes it — standard taskbar toggle semantics.
   */
  togglePanel() {
    if (this.div.style.display === 'none') {
      this.show();
    } else if (this.activeWindow === 'panel') {
      this.hide();
    } else {
      this.frontPanel();
    }
  }
  /**
   * Taskbar entry for a compare window: minimized reopens, inactive
   * focuses, active minimizes — standard taskbar toggle semantics.
   * @param {string} key - The warning key.
   */
  toggleCompare(key) {
    const win = this.compareWins.get(key);
    if (!win) {
      return;
    }
    if (win.minimized) {
      this.restoreCompare(key);
    } else if (this.activeWindow === key) {
      this.minimizeCompare(key);
    } else {
      this.focusCompare(key);
    }
  }
  /**
   * The taskbar is always visible: it holds the panel entry plus every open
   * compare window, so there is always a way back.
   */
  updateTaskbarVisibility() {
    if (!this.taskbar) {
      return;
    }
    this.taskbar.style.display = '';
  }
  /**
   * Chrome-style `⋮` overflow menu: outside pointer-down or `Escape` closes.
   * @param {boolean} [force] - Force open/closed instead of toggling.
   */
  toggleMenu(force) {
    const show = force !== undefined ? force : this.menu.hidden;
    this.menu.hidden = !show;
    this.menuButton.setAttribute('aria-expanded', String(show));
    if (show) {
      this.menuCloser = (e) => {
        const {target} = e;
        if (!isElementValue(target)) {
          return;
        }
        if (!this.menu.hidden && !this.menu.contains(target) && !this.menuButton.contains(target)) {
          this.toggleMenu(false);
        }
      };
      document.addEventListener('pointerdown', this.menuCloser, true);
    } else if (this.menuCloser) {
      document.removeEventListener('pointerdown', this.menuCloser, true);
      this.menuCloser = null;
    }
  }
  /**
   * Restores persisted panel size/position (bottom-right defaults).
   * Persisted positions predate the viewport clamp (or the screen shrank
   * since), so they are clamped back on-screen: a reviveable panel.
   * @returns {boolean} True when a persisted position was restored.
   */
  applyGeometry() {
    // A maximized window is viewport-sized, never persisted geometry.
    if (this.div?.dataset?.maximized === 'true') {
      return false;
    }
    try {
      const raw = localStorage.getItem('rti-panel-geometry');
      if (!raw) {
        return false;
      }
      const geo = JSON.parse(raw);
      if (geo.width) {
        this.div.style.width = geo.width;
      }
      if (geo.height) {
        this.div.style.height = geo.height;
      }
      const {divAll} = TypePanel;
      if (geo.left !== undefined && geo.top !== undefined) {
        divAll.style.left = geo.left;
        divAll.style.top = geo.top;
        divAll.style.right = 'auto';
        divAll.style.bottom = 'auto';
        const left = Number.parseFloat(divAll.style.left);
        const top = Number.parseFloat(divAll.style.top);
        if (Number.isFinite(left) && Number.isFinite(top)) {
          const pos = this.clampToViewport(divAll, left, top, this.titlebar?.offsetHeight || 28);
          divAll.style.left = `${pos.x}px`;
          divAll.style.top = `${pos.y}px`;
        }
        return true;
      }
      return false;
    } catch {
      // Corrupt geometry must never break the panel.
      return false;
    }
  }
  /**
   * Docks a fresh (never-moved) panel at the configured start position:
   * a corner re-anchors, `center` measures the live size once laid out.
   * Persisted drag positions win over it — callers skip this when
   * geometry was restored.
   */
  applyStartPosition() {
    const {divAll} = TypePanel;
    if (!divAll || typeof window === 'undefined') {
      return;
    }
    const pos = options.panelPosition;
    divAll.style.position = 'fixed';
    if (pos === 'center') {
      // Fallbacks only cover measuring before layout; finalFunc re-docks
      // once appended, and the menu path always measures laid-out DOM.
      const w = divAll.offsetWidth || 640;
      const h = divAll.offsetHeight || 320;
      const at = this.clampToViewport(
        divAll,
        Math.round(window.innerWidth / 2 - w / 2),
        Math.round(window.innerHeight / 2 - h / 2),
      );
      divAll.style.left = `${at.x}px`;
      divAll.style.top = `${at.y}px`;
      divAll.style.right = 'auto';
      divAll.style.bottom = 'auto';
      return;
    }
    const top = pos.startsWith('top');
    const leftSide = pos.endsWith('left');
    divAll.style.top = top ? '0px' : 'auto';
    divAll.style.bottom = top ? 'auto' : '0px';
    divAll.style.left = leftSide ? '0px' : 'auto';
    divAll.style.right = leftSide ? 'auto' : '0px';
  }
  /**
   * Applies the settings-menu start position: validates the select,
   * persists it, and re-docks a fresh panel live.
   */
  applyChosenPosition() {
    const pos = assertPanelPosition(this.selectPosition.value);
    this.selectPosition.value = pos;
    localStorage.setItem('rti-panel-position', pos);
    options.panelPosition = pos;
    this.applyStartPosition();
  }
  /**
   * Persists current panel size/position for the next page load.
   * Maximized size is viewport-derived and never persisted; popped-out
   * size (`100%`/`100vh`, popup-managed) is never persisted either, or it
   * would clobber the good docked geometry with popup-managed values.
   */
  saveGeometry() {
    if (this.div?.dataset?.maximized === 'true') {
      return;
    }
    if (this.popoutWin && !this.popoutWin.closed) {
      return;
    }
    try {
      const {divAll} = TypePanel;
      localStorage.setItem(
        'rti-panel-geometry',
        JSON.stringify({
          width: this.div.style.width || undefined,
          height: this.div.style.height || undefined,
          left: divAll.style.left || undefined,
          top: divAll.style.top || undefined,
        }),
      );
    } catch {
      // Storage may be unavailable; panel still works.
    }
  }
  /**
   * Records resizes so a bigger panel survives reloads.
   * @param {HTMLDivElement} div - The panel body.
   */
  observeGeometry(div) {
    if (typeof ResizeObserver === 'undefined') {
      div.addEventListener('mouseup', () => this.saveGeometry());
      return;
    }
    let timer;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => this.saveGeometry(), 200);
    });
    observer.observe(div);
  }
  /**
   * Activates whatever window a grab started on: compare windows by key,
   * the main panel wrapper otherwise. Grabbing always marks, like any OS.
   * @param {HTMLElement} root - The dragged/resized wrapper.
   */
  activateRoot(root) {
    const key = root?.dataset?.rtiWin;
    if (key && this.compareWins.has(key)) {
      this.focusCompare(key);
    } else if (root === TypePanel.divAll) {
      this.frontPanel();
    }
  }
  /**
   * Pulls every explicitly-positioned window back on-screen (panel plus
   * all live compare windows). Runs on viewport resize: docking devtools
   * or unplugging a monitor shrinks the viewport, stranding positions
   * that were valid a moment ago with no grab left to revive them.
   * Bottom/right-anchored panels are skipped — anchoring can't strand.
   */
  clampAllToViewport() {
    const {divAll} = TypePanel;
    if (divAll) {
      const left = Number.parseFloat(divAll.style.left);
      const top = Number.parseFloat(divAll.style.top);
      if (Number.isFinite(left) && Number.isFinite(top)) {
        const pos = this.clampToViewport(divAll, left, top, this.titlebar?.offsetHeight || 28);
        divAll.style.left = `${pos.x}px`;
        divAll.style.top = `${pos.y}px`;
      }
    }
    for (const win of this.compareWins.values()) {
      if (!win.el?.isConnected) {
        continue;
      }
      const left = Number.parseFloat(win.el.style.left);
      const top = Number.parseFloat(win.el.style.top);
      if (!Number.isFinite(left) || !Number.isFinite(top)) {
        continue;
      }
      const pos = this.clampToViewport(win.el, left, top, win.titlebar?.offsetHeight || 28);
      win.el.style.left = `${pos.x}px`;
      win.el.style.top = `${pos.y}px`;
    }
  }
  /**
   * Wires the shrink-revive listener once per view (main window plus any
   * popped-out one). The handler always goes through the live singleton,
   * so rebuilt panels never stack duplicate listeners.
   * @param {Window|null} view - The view to watch.
   */
  ensureViewportClamp(view) {
    if (!view || typeof view.addEventListener !== 'function' || TypePanel.viewportClampedViews.has(view)) {
      return;
    }
    TypePanel.viewportClampedViews.add(view);
    view.addEventListener('resize', () => TypePanel.instance?.clampAllToViewport());
    this.ensurePageshowRecovery(view);
  }
  /**
   * Wires back-forward-cache recovery once per view: a `pageshow` with
   * `persisted` means the page (and this panel) was resurrected without
   * re-running any script, so a pop-out that died meanwhile must dock home
   * — otherwise the page believes it is popped out while showing nothing.
   * @param {Window|null} view - The view to watch.
   */
  ensurePageshowRecovery(view) {
    if (!view || typeof view.addEventListener !== 'function' || TypePanel.pageshowViews.has(view)) {
      return;
    }
    TypePanel.pageshowViews.add(view);
    view.addEventListener(
      'pageshow',
      (e) => {
        if (e?.persisted && TypePanel.instance?.reattachStranded()) {
          TypePanel.instance.show();
        }
      },
    );
  }
  /**
   * A window is never draggable fully off-screen — its caption
   * stays on-screen and grabbable, so every window stays "reviveable".
   * Clamps a desired left/top so the top edge (caption) never leaves the
   * viewport vertically and a horizontal sliver always stays reachable.
   * @param {HTMLElement} root - The positioned wrapper being moved.
   * @param {number} x - Desired left in px.
   * @param {number} y - Desired top in px.
   * @param {number} [captionH] - Caption height to keep visible.
   * @returns {{x: number, y: number}} Clamped position.
   */
  clampToViewport(root, x, y, captionH = 28) {
    const view = root?.ownerDocument?.defaultView ?? (typeof window === 'undefined' ? undefined : window);
    const vw = view?.innerWidth;
    const vh = view?.innerHeight;
    if (!Number.isFinite(vw) || !Number.isFinite(vh)) {
      return {x, y};
    }
    const rect = root.getBoundingClientRect?.();
    const w = rect?.width || root.offsetWidth || 0;
    const gripX = 64;
    const cap = Math.max(1, captionH || 28);
    return {
      x: Math.min(Math.max(x, gripX - w), vw - gripX),
      y: Math.min(Math.max(y, 0), Math.max(0, vh - cap)),
    };
  }
  /**
   * Makes the panel movable by dragging the blue titlebar only.
   * Clicks on caption buttons (`_`, `□`, pop-out) never start a drag, and
   * maximized windows never drag until restored. Double-clicking the
   * titlebar runs `onDblClick` (the maximize toggle). The caption is
   * clamped into the viewport: it can never be dragged off-screen and lost.
   * Move/up listeners follow the window's own document, so dragging also
   * works popped out (a popup dispatches moves to its own document, never
   * the opener's).
   * @param {HTMLElement} handle - The titlebar to drag by.
   * @param {HTMLElement} root - The positioned wrapper to move.
   * @param {Function} [onDblClick] - Called on titlebar double-click.
   * @param {Function} [isMaximized] - True while the window is maximized.
   */
  makeDraggable(handle, root, onDblClick, isMaximized) {
    handle.addEventListener(
      'mousedown',
      (e) => {
      // The window's own document (popup or page): moves land where the grab
      // lives. Resolved per grab, so windows adopted across documents (pop-out)
      // follow their current home, not the one they were built in.
        const moveDoc = root?.ownerDocument || document;
        const {target} = e;
        if (!isElementValue(target) || target.closest('button')) {
          return;
        }
        if (isMaximized?.()) {
          return;
        }
        this.activateRoot(root);
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        const rect = root.getBoundingClientRect();
      // Switch from bottom/right anchoring to explicit left/top while dragging.
        root.style.left = `${rect.left}px`;
        root.style.top = `${rect.top}px`;
        root.style.right = 'auto';
        root.style.bottom = 'auto';
        root.style.position = 'fixed';
        const captionH = handle.offsetHeight || 28;
        const onMove = (ev) => {
          const pos = this.clampToViewport(
            root,
            rect.left + ev.clientX - startX,
            rect.top + ev.clientY - startY,
            captionH,
          );
          root.style.left = `${pos.x}px`;
          root.style.top = `${pos.y}px`;
        };
        const onUp = () => {
          moveDoc.removeEventListener('mousemove', onMove);
          moveDoc.removeEventListener('mouseup', onUp);
          this.saveGeometry();
        };
        moveDoc.addEventListener('mousemove', onMove);
        moveDoc.addEventListener('mouseup', onUp);
      },
    );
    if (onDblClick) {
      handle.addEventListener(
        'dblclick',
        (e) => {
          const {target} = e;
          if (!isElementValue(target)) {
            return;
          }
          const tag = target.tagName ?? target.tag;
          const isButton = typeof tag === 'string' && tag.toLowerCase() === 'button';
          if (target.closest('button') || isButton) {
            return;
          }
          onDblClick();
        },
      );
    }
  }
  /**
   * 8-direction resizing with matching resize cursors (see
   * `.rti-handle-*`). Only the edge/corner grips resize; the body/table area
   * never does, and maximized windows ignore grabs until restored. The grips
   * sit outside the window frame (negative offsets) so they never overlay
   * the body's scrollbars; the window keeps `overflow: visible` so the
   * outside grips are not clipped away.
   * The top (`n`) grip is a thin strip above the titlebar: grabbing it
   * resizes while grabbing the titlebar itself drags — no conflation.
   * West/north grips also move the wrapper, switching it from bottom/right
   * anchoring to explicit left/top just like dragging does. Like dragging,
   * move/up listeners follow the window's own document (pop-out safe).
   * @param {HTMLElement} handle - The edge/corner grip.
   * @param {string} dir - Resize direction (`e`, `w`, `n`, `s` and combos).
   * @param {HTMLElement} box - The window body to resize.
   * @param {HTMLElement} root - The positioned wrapper to move for w/n grips.
   * @param {Function} onDone - Called on mouse-up (e.g. persist geometry).
   */
  makeResizable(handle, dir, box, root, onDone) {
    handle.addEventListener(
      'mousedown',
      (e) => {
      // The window's own document (popup or page): moves land where the grab
      // lives — resolved per grab like dragging, for the same pop-out reason.
        const moveDoc = root?.ownerDocument || document;
        if (box?.dataset?.maximized === 'true') {
          return;
        }
        this.activateRoot(root);
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = box.offsetWidth;
        const startH = box.offsetHeight;
        const rect = root.getBoundingClientRect();
      // Anchor explicitly so west/north growth can push left/top around.
        root.style.left = `${rect.left}px`;
        root.style.top = `${rect.top}px`;
        root.style.right = 'auto';
        root.style.bottom = 'auto';
        root.style.position = 'fixed';
        const minW = 320;
        const minH = 120;
        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (dir.includes('e')) {
            box.style.width = `${Math.max(minW, startW + dx)}px`;
          }
          if (dir.includes('s')) {
            box.style.height = `${Math.max(minH, startH + dy)}px`;
          }
          if (dir.includes('w')) {
            const grow = Math.min(dx, startW - minW);
            box.style.width = `${startW - grow}px`;
            const topNow = Number.parseFloat(root.style.top) || rect.top;
            root.style.left = `${this.clampToViewport(root, rect.left + grow, topNow).x}px`;
          }
          if (dir.includes('n')) {
            const grow = Math.min(dy, startH - minH);
            box.style.height = `${startH - grow}px`;
            const leftNow = Number.parseFloat(root.style.left) || rect.left;
            root.style.top = `${this.clampToViewport(root, leftNow, rect.top + grow).y}px`;
          }
        };
        const onUp = () => {
          moveDoc.removeEventListener('mousemove', onMove);
          moveDoc.removeEventListener('mouseup', onUp);
          onDone();
        };
        moveDoc.addEventListener('mousemove', onMove);
        moveDoc.addEventListener('mouseup', onUp);
      },
    );
  }
  /**
   * Maximizes the panel to fill the viewport, or restores the last saved
   * size/position when already maximized. The window geometry itself goes
   * through the shared core; only the outer container positioning stays
   * panel-specific, stashed on the instance like before.
   */
  togglePanelMaximize() {
    const {div} = this;
    const {divAll} = TypePanel;
    if (!div || !divAll) {
      return;
    }
    if (div.dataset.maximized === 'true') {
      const saved = this.panelMaxGeo;
      if (saved) {
        divAll.style.left = saved.left;
        divAll.style.top = saved.top;
        divAll.style.right = saved.right;
        divAll.style.bottom = saved.bottom;
        divAll.style.position = saved.position;
      }
      this.panelMaxGeo = null;
      toggleWindowMaximize(div, this.buttonMaximize);
      return;
    }
    this.panelMaxGeo = {
      left: divAll.style.left,
      top: divAll.style.top,
      right: divAll.style.right,
      bottom: divAll.style.bottom,
      position: divAll.style.position,
    };
    toggleWindowMaximize(div, this.buttonMaximize);
    divAll.style.position = 'fixed';
    divAll.style.left = '8px';
    divAll.style.top = '8px';
    divAll.style.right = 'auto';
    divAll.style.bottom = 'auto';
    this.frontPanel();
  }
  /**
   * Pops the panel into a separate window (e.g. a 2nd screen); toggles back.
   * The popup opens where/how big the panel currently is, and while popped
   * out the panel fills the whole popup window via inline styles (no
   * dependence on cloned stylesheets). Docking restores exact inline styles.
   */
  popout() {
    if (this.popoutWin && !this.popoutWin.closed) {
      const popup = this.popoutWin;
      this.dock();
      popup.close();
      return;
    }
    const rect = this.div.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect.width) || 800);
    const height = Math.max(120, Math.round(rect.height) || 600);
    const screenX = typeof window.screenX === 'number' ? window.screenX : 0;
    const screenY = typeof window.screenY === 'number' ? window.screenY : 0;
    const left = Math.round(screenX + (rect.left || 0));
    const top = Math.round(screenY + (rect.top || 0));
    // Fresh window every time (`_blank`, never a name): a named window would
    // recapture a stale popup from before a reload and steal the fresh panel
    // into it, so the page looks empty while believing it is popped out.
    const popup = window.open('', '_blank', `width=${width},height=${height},left=${left},top=${top}`);
    if (!popup) {
      console.warn('RTI pop-out blocked by the browser.');
      return;
    }
    popup.document.title = 'RTI Type Panel';
    for (const node of document.querySelectorAll('style')) {
      popup.document.head.appendChild(node.cloneNode(true));
    }
    this.poppedDivAllCss = TypePanel.divAll.style.cssText;
    this.poppedDivCss = this.div.style.cssText;
    this.poppedTitleCss = this.titlebar.style.cssText;
    this.poppedBodyCss = this.body.style.cssText;
    popup.document.body.style.margin = '0';
    popup.document.body.style.padding = '0';
    popup.document.body.append(TypePanel.divAll);
    for (const [, win] of this.compareWins) {
      popup.document.body.append(win.el);
    }
    this.ensureEsc(popup.document);
    this.ensureFocus(popup.document);
    // Fill the popup window; flex column lets the body take leftover space no
    // matter how tall the wrapped toolbar is (no magic-number max-heights).
    Object.assign(
      TypePanel.divAll.style,
      {
        position: 'static',
        left: '',
        top: '',
        right: '',
        bottom: '',
        width: '100%',
        margin: '0',
        zIndex: '',
      },
    );
    Object.assign(
      this.div.style,
      {
        width: '100%',
        maxWidth: 'none',
        maxHeight: 'none',
        height: '100vh',
        margin: '0',
        borderRadius: '0',
        border: 'none',
        boxShadow: 'none',
        display: 'flex',
        flexDirection: 'column',
      },
    );
    Object.assign(this.titlebar.style, {
      borderRadius: '0',
    });
    Object.assign(
      this.body.style,
      {
        flex: '1', minHeight: '0', maxHeight: 'none', overflow: 'auto',
      },
    );
    TypePanel.divAll.classList.add('rti-popped');
    popup.addEventListener(
      'beforeunload',
      () => {
        this.dock();
      },
    );
    this.popoutWin = popup;
    this.buttonPopout.textContent = '🗗';
    this.buttonPopout.title = 'Dock back to page';
  }
  /**
   * Moves the panel back into the page and restores its pre-popout styles,
   * then re-applies the persisted docked size/position. Also clears the
   * pop-out state and button, so every close path (toggle, popup `×`,
   * dead-popup recovery) funnels through here.
   */
  dock() {
    if (TypePanel.divAll) {
      TypePanel.divAll.classList.remove('rti-popped');
      document.body.append(TypePanel.divAll);
      // Compare windows come home too, or they'd die with the popup.
      for (const [, win] of this.compareWins) {
        document.body.append(win.el);
      }
      if (this.poppedDivAllCss !== null) {
        TypePanel.divAll.style.cssText = this.poppedDivAllCss;
      }
      if (this.poppedDivCss !== null) {
        this.div.style.cssText = this.poppedDivCss;
      }
      if (this.poppedTitleCss !== null) {
        this.titlebar.style.cssText = this.poppedTitleCss;
      }
      if (this.poppedBodyCss !== null) {
        this.body.style.cssText = this.poppedBodyCss;
      }
      this.poppedDivAllCss = null;
      this.poppedDivCss = null;
      this.poppedTitleCss = null;
      this.poppedBodyCss = null;
      this.applyGeometry();
    }
    this.popoutWin = null;
    if (this.buttonPopout) {
      this.buttonPopout.textContent = '⧉';
      this.buttonPopout.title = 'Pop out to own window';
    }
  }
  /**
   * Brings the panel home after its pop-out window died: closing the popup
   * via `×` leaves the wrapper connected to a dead document (`isConnected`
   * stays true), so without this the singleton hand-back keeps rendering
   * into the closed window while the page shows nothing and no button can
   * bring it back. A dead popup — or a wrapper living in any document but
   * this one — docks back into the current page.
   * @returns {boolean} True when the panel was stranded and docked home.
   */
  reattachStranded() {
    const {divAll} = TypePanel;
    if (!divAll) {
      return false;
    }
    const home = divAll.ownerDocument;
    const foreign = home !== undefined && home !== null && home !== document;
    const popupDead = Boolean(this.popoutWin && this.popoutWin.closed);
    if (!foreign && !popupDead) {
      return false;
    }
    this.dock();
    return true;
  }
  /**
   * Renders one diagnosis finding as an interactive row. Union findings
   * expand to the closest member's own findings; everything is selectable.
   * @param {object} finding - One `explainMismatch` finding.
   * @returns {HTMLElement} The row element.
   */
  renderFinding(finding) {
    const row = Div(
      {
        className: `rti-finding rti-finding-${finding.kind}${finding.info ? ' rti-finding-info' : ''}`,
      },
      Div(
        {},
        Span({
          className: 'rti-badge',
          textContent: finding.info ? `${finding.kind} · info` : finding.kind,
        }),
        Span({
          className: 'rti-path',
          textContent: finding.path,
        }),
      ),
      Div({
        textContent: finding.detail || '',
      }),
      Div({
        textContent: `expected ${finding.expected}, got ${finding.actual}`,
      }),
    );
    if (finding.fix) {
      row.append(Div({
        className: 'rti-fix',
        textContent: `→ ${finding.fix}`,
      }));
    }
    if (finding.children?.length) {
      row.append(Details(
        {
          open: finding.children.length <= 2,
        },
        Summary({
          textContent: `Closest match problems (${finding.children.length})`,
        }),
        ...finding.children.map((_) => this.renderFinding(_)),
      ));
    }
    return row;
  }
  /**
   * Renders one type-tree level as a climbable nested disclosure: hover any
   * row for the full type, expand to climb one level deeper. The actual value
   * is probed per level so ✗ pinpoints the failing depth (⚠ means the
   * container shape matches and only its contents fail); keyof levels list
   * every allowed key with the value marked present/missing. Condition
   * branches carry entered/not-entered marks instead of hiding a branch.
   * @param {object} node - One `buildTypeTree` node.
   * @param {number} depth - Nesting depth (first two levels start open).
   * @param {boolean} dimmed - True for a decided-away conditional branch.
   * @returns {HTMLElement} The tree element.
   */
  renderTypeNode(node, depth, dimmed = false) {
    const mark = node.passes === true ? '✓' : node.passes === 'shape' ? '⚠' : node.passes === false ? '✗' : '?';
    const markCls = node.passes === true ? 'rti-pass' : node.passes === 'shape' ? 'rti-warn' : node.passes === false ? 'rti-fail' : '';
    const head = Summary(
      {
        title: node.full,
      },
      Span({
        className: markCls,
        textContent: `${mark} `,
      }),
      Span({
        className: 'rti-path',
        textContent: node.label,
      }),
      Span({
        className: 'rti-kind',
        textContent: node.kind,
      }),
    );
    if (node.optional === true) {
      head.append(Span({
        className: 'rti-optional',
        textContent: 'optional',
      }));
    }
    if (node.entered === true) {
      head.append(Span({
        className: 'rti-entered',
        textContent: 'entered',
      }));
    } else if (dimmed) {
      head.append(Span({
        className: 'rti-skipped',
        textContent: 'not entered',
      }));
    }
    const box = Div({
      className: dimmed ? 'rti-tree rti-dimmed' : 'rti-tree',
    });
    const open = Details({
      open: depth < 2 || node.passes === false || node.passes === 'shape',
    }, head);
    if (node.detail) {
      open.append(Div({
        textContent: node.detail,
      }));
    }
    if (node.fix) {
      open.append(Div({
        className: 'rti-fix',
        textContent: `→ ${node.fix}`,
      }));
    }
    if (node.keys) {
      const chips = Div(
        {},
        Span({
          textContent: 'Allowed: ',
        }),
        ...node.keys.map((_) => Span({
          className: 'rti-chip',
          textContent: String(_),
        })),
      );
      if (node.moreKeys > 0) {
        chips.append(Span({
          textContent: ` (+${node.moreKeys} more)`,
        }));
      }
      if (node.valueInKeys === false) {
        chips.append(Div(
          {},
          Span({
            className: 'rti-chip rti-chip-bad',
            textContent: JSON.stringify(node.value ?? null) ?? '?',
          }),
          Span({
            textContent: ' is not among them.',
          }),
        ));
        if (node.suggestion) {
          chips.append(Div({
            className: 'rti-fix',
            textContent: `→ Did you mean \`${node.suggestion}\`?`,
          }));
        }
      } else if (node.valueInKeys === true) {
        chips.append(Div(
          {},
          Span({
            className: 'rti-chip rti-chip-ok',
            textContent: JSON.stringify(node.value ?? null) ?? '?',
          }),
          Span({
            textContent: ' is allowed here — another level fails.',
          }),
        ));
      }
      open.append(chips);
    }
    if (node.children?.length) {
      const dimChild = (/** @type {object} */ _) => node.kind === 'condition' && node.decision !== undefined && _.entered !== true;
      open.append(...node.children.map((_) => this.renderTypeNode(_, depth + 1, dimChild(_))));
    }
    if (node.truncated) {
      open.append(Div({
        textContent: '(tree truncated: too deep/wide to expand fully)',
      }));
    }
    box.append(open);
    return box;
  }
  /**
   * Builds the comparison content (diagnosis, stub, type tree, panes).
   * The Actual pane renders the value as its own expandable tree with
   * every failing row highlighted, so the mismatch is visible in place
   * instead of only in the Diagnosis list above it.
   * @param {import('./Warning.js').Warning} warnObj - The row to inspect.
   * @returns {HTMLDivElement} Content element.
   */
  buildCompareContent(warnObj) {
    const body = Div({});
    const btnCopy = Button({
      textContent: 'Copy',
      title: 'Copy comparison to clipboard',
      onclick: () => this.copyCompare(warnObj, btnCopy),
    });
    const {expectPretty, actualPretty} = formatCompare(warnObj.expect, warnObj.value);
    const Grid = genJsx('div');
    // Lazy on-click diagnosis: diffed here, in the rendering realm, only
    // when the comparator opens. Twins loading late can resolve more than
    // the checker knew at report time, and nothing is spent per error.
    let diagnosis;
    try {
      diagnosis = explainMismatch(warnObj.value, warnObj.expect, warnObj.name);
    } catch {
      diagnosis = {
        findings: [],
        stub: '',
      };
    }
    let failPaths;
    try {
      failPaths = collectFailPaths(diagnosis.findings);
    } catch {
      failPaths = new Set();
    }
    let actualNode;
    try {
      actualNode = renderActualValue(warnObj.value, warnObj.name, failPaths) ??
        renderCellValue(warnObj.value);
    } catch {
      try {
        actualNode = renderCellValue(warnObj.value);
      } catch {
        actualNode = Pre({}, actualPretty);
      }
    }
    body.append(
      btnCopy,
      Div({}, warnObj.msg || ''),
      H3({}, 'Diagnosis'),
    );
    if (diagnosis.findings.length) {
      body.append(...diagnosis.findings.map((_) => this.renderFinding(_)));
    } else {
      body.append(Div({
        textContent: 'The value now passes (or the shape is opaque to the differ); see raw messages below.',
      }));
    }
    if (diagnosis.stub) {
      body.append(
        H3({}, 'To make it work, add the missing keys'),
        Pre({}, diagnosis.stub),
      );
    }
    let tree;
    try {
      const rootLabel = typeof warnObj.expect === 'string' ? warnObj.expect : warnObj.name;
      tree = buildTypeTree(warnObj.expect, warnObj.value, rootLabel, undefined, warnObj.name);
    } catch {
      tree = undefined;
    }
    if (tree) {
      body.append(H3({}, 'Type tree (expand to climb, hover for full type)'));
      body.append(this.renderTypeNode(tree, 0));
    }
    body.append(
      Grid(
        {
          className: 'rti-compare',
        },
        Div({}, H3({}, 'Expected'), Pre({}, expectPretty)),
        Div({}, H3({}, 'Actual'), actualNode),
      ),
    );
    if (warnObj.detailStrings?.length) {
      body.append(Details(
        {},
        Summary({
          textContent: `Raw validator messages (${warnObj.detailStrings.length})`,
        }),
        ...warnObj.detailStrings.map((_) => Div({
          textContent: _,
        })),
      ));
    }
    body.append(
      Div(
        {
          style: {
            fontSize: '12px',
            color: '#555',
          },
        },
        `Hits: ${warnObj.hits} — fix the JSDoc/type or the value, then reload.`,
      ),
    );
    return body;
  }
  /**
   * Opens one compare window per warning row (drag by the blue
   * titlebar, `_` minimizes to the taskbar, `□` maximizes (`❐` restores),
   * double-clicking the titlebar toggles maximize, `×` destroys, `Escape`
   * closes the topmost). Reopening a live row focuses it instead of
   * duplicating.
   * @param {import('./Warning.js').Warning} warnObj - The row to inspect.
   */
  openComparator(warnObj) {
    if (!warnObj) {
      return;
    }
    const key = `${warnObj.loc}-${warnObj.name}`;
    const existing = this.compareWins.get(key);
    if (existing?.el.isConnected) {
      if (existing.minimized) {
        this.restoreCompare(key);
      } else {
        this.focusCompare(key);
      }
      return;
    }
    if (existing) {
      this.compareWins.delete(key);
    }
    // Windows live in whichever document currently hosts the panel, so they
    // follow it into the popped-out window.
    const hostDoc = TypePanel.divAll?.ownerDocument || document;
    const view = hostDoc.defaultView || window;
    const n = this.winSeq++ % 10;
    const el = Div({
      className: 'rti-compare-win',
      dataset: {
        rtiWin: key,
      },
    });
    const left = Math.max(8, Math.round(view.innerWidth * 0.5 - 380 + n * 32));
    const top = Math.max(8, Math.round(view.innerHeight * 0.15 + n * 28));
    const pos = this.clampToViewport(el, left, top);
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
    const title = Span({
      className: 'rti-title',
      textContent: `Compare: ${warnObj.loc} / ${warnObj.name}`,
    });
    const btnMin = Button({
      textContent: '_',
      title: 'Minimize to taskbar',
      onclick: () => this.minimizeCompare(key),
    });
    const btnMax = Button({
      textContent: '□',
      title: 'Maximize',
      onclick: () => this.toggleCompareMaximize(key),
    });
    const btnClose = Button({
      textContent: '×',
      title: 'Close',
      onclick: () => this.closeCompare(key),
    });
    const titlebar = Div(
      {
        className: 'rti-titlebar',
        title: 'Drag to move window',
      },
      title,
      Div({
        className: 'rti-caption',
      }, btnMin, btnMax, btnClose),
    );
    el.append(titlebar, Div({
      className: 'rti-compare-body',
    }, this.buildCompareContent(warnObj)));
    for (const dir of ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']) {
      const handle = Div({
        className: `rti-handle rti-handle-${dir}`,
        dataset: {dir},
      });
      el.append(handle);
      this.makeResizable(handle, dir, el, el, () => {});
    }
    // No per-element focus listener: document-capture (ensureFocus) fronts
    // the window even when a subtree grip stops mousedown propagation.
    hostDoc.body.append(el);
    this.compareWins.set(key, {
      el,
      titlebar,
      btnMax,
      minimized: false,
    });
    this.makeDraggable(
      titlebar,
      el,
      () => this.toggleCompareMaximize(key),
      () => el.dataset?.maximized === 'true',
    );
    this.ensureEsc(hostDoc);
    this.ensureFocus(hostDoc);
    this.refreshCompareTaskbar();
    this.updateTaskbarVisibility();
    this.focusCompare(key);
  }
  /**
   * Brings a compare window to the front and marks it active.
   * @param {string} key - The warning key.
   */
  focusCompare(key) {
    const win = this.compareWins.get(key);
    if (!win || win.minimized) {
      return;
    }
    win.el.style.zIndex = String(++this.winZ);
    if (this.taskbar) {
      this.taskbar.style.zIndex = String(this.winZ + 1);
    }
    this.compareFocus = [...this.compareFocus.filter((_) => _ !== key), key];
    this.setActive(key);
  }
  /**
   * The focused window: a compare key, `'panel'`, or `null` (nothing).
   * @type {string|null}
   */
  activeWindow = null;
  /**
   * The one and only place active-state is painted: clear everything, then
   * mark the single active window (compare, panel) or nothing at all.
   * @param {string|null} id - Compare key, `'panel'`, or null.
   */
  setActive(id) {
    this.activeWindow = id;
    for (const [key, win] of this.compareWins) {
      win.titlebar?.classList.toggle('rti-inactive', key !== id);
    }
    this.titlebar?.classList.toggle('rti-inactive', id !== 'panel');
    this.refreshCompareTaskbar();
  }
  /**
   * Settles activity after programmatic changes (minimize/close/hide): the
   * topmost visible window by z-order wins, else the panel if visible.
   */
  settleActive() {
    this.setActive(this.topCompareKey() ?? (this.div.style.display !== 'none' ? 'panel' : null));
  }
  /**
   * Key of the topmost visible compare window, if any.
   * @returns {string|null} Top key or null.
   */
  topCompareKey() {
    const panelZ = Number(TypePanel.divAll?.style.zIndex) || 10000;
    let topKey = null;
    let topZ = panelZ;
    for (const [key, win] of this.compareWins) {
      const z = Number(win.el.style.zIndex) || 0;
      if (!win.minimized && win.el.isConnected && z > topZ) {
        topZ = z;
        topKey = key;
      }
    }
    return topKey;
  }
  /**
   * Minimizes a compare window into a taskbar entry.
   * @param {string} key - The warning key.
   */
  minimizeCompare(key) {
    const win = this.compareWins.get(key);
    if (!win) {
      return;
    }
    win.minimized = true;
    win.el.style.display = 'none';
    this.refreshCompareTaskbar();
    this.updateTaskbarVisibility();
    this.settleActive();
  }
  /**
   * Restores a minimized compare window.
   * @param {string} key - The warning key.
   */
  restoreCompare(key) {
    const win = this.compareWins.get(key);
    if (!win) {
      return;
    }
    win.minimized = false;
    win.el.style.display = '';
    this.refreshCompareTaskbar();
    this.updateTaskbarVisibility();
    this.focusCompare(key);
  }
  /**
   * Maximizes a compare window to fill the viewport, or restores the last
   * saved size/position when already maximized. Minimized windows ignore
   * the toggle; restore brings back exactly the window that was maximized.
   * Geometry goes through the shared core, focus stays compare-specific.
   * @param {string} key - The warning key.
   */
  toggleCompareMaximize(key) {
    const win = this.compareWins.get(key);
    if (!win || win.minimized) {
      return;
    }
    toggleWindowMaximize(win.el, win.btnMax);
    this.focusCompare(key);
  }
  /**
   * Closes (destroys) a compare window. Gone means gone.
   * @param {string} key - The warning key.
   */
  closeCompare(key) {
    const win = this.compareWins.get(key);
    if (!win) {
      return;
    }
    win.el.remove();
    this.compareWins.delete(key);
    this.compareFocus = this.compareFocus.filter((_) => _ !== key);
    this.refreshCompareTaskbar();
    this.updateTaskbarVisibility();
    this.settleActive();
  }
  /**
   * Closes the topmost visible compare window (Escape).
   */
  closeTopCompare() {
    for (let i = this.compareFocus.length - 1; i >= 0; i--) {
      const key = this.compareFocus[i];
      const win = this.compareWins.get(key);
      if (win && !win.minimized && win.el.isConnected) {
        this.closeCompare(key);
        return;
      }
    }
  }
  /**
   * Rebuilds taskbar entries: the panel plus one per open compare window.
   * Taskbar toggles: minimized entries reopen, inactive ones focus, the
   * active one minimizes. Minimizing happens nowhere else from here.
   */
  refreshCompareTaskbar() {
    if (!this.taskbarWins || !this.taskbarRti) {
      return;
    }
    const active = this.activeWindow;
    const panelActive = active === 'panel';
    this.taskbarRti.className = panelActive ? 'rti-taskbar-entry rti-taskbar-active' : 'rti-taskbar-entry';
    this.taskbarWins.innerHTML = '';
    for (const [key, win] of this.compareWins) {
      const label = key.length > 28 ? `…${key.slice(-27)}` : key;
      const isActive = key === active && !win.minimized;
      let title = `Focus compare window (${key})`;
      if (win.minimized) {
        title = `Open compare window (${key})`;
      } else if (isActive) {
        title = `Minimize compare window (${key})`;
      }
      this.taskbarWins.append(Button({
        className: isActive ? 'rti-taskbar-entry rti-taskbar-active' : 'rti-taskbar-entry',
        textContent: label,
        title,
        onclick: () => this.toggleCompare(key),
      }));
    }
  }
  /**
   * Listens for Escape on a document once, closing the topmost compare.
   * @param {Document} doc - The document to listen on.
   */
  ensureEsc(doc) {
    if (!doc || this.escDocs.has(doc)) {
      return;
    }
    this.escDocs.add(doc);
    doc.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') {
          this.closeTopCompare();
        }
      },
    );
  }
  /**
   * Fronts whichever compare window a mousedown lands in, or the main panel
   * itself (`.rti-all`) — which otherwise stays buried once any compare
   * window (z-index past the panel's fixed one) exists. Capture phase on
   * the document: subtree grips stop propagation on mousedown, which would
   * starve a per-element bubble listener.
   * @param {Document} doc - The document to listen on.
   */
  ensureFocus(doc) {
    if (!doc || this.focusDocs.has(doc)) {
      return;
    }
    this.focusDocs.add(doc);
    this.ensureViewportClamp(doc.defaultView || null);
    // mousedown AND pointerdown: touch/pen dispatch pointer events that may
    // never become mousedowns. Fronting is idempotent, so double delivery
    // from both is harmless.
    const onPress = (e) => {
      // The whole rule: clear everything, mark only the clicked window.
      // Taskbar entries are exempt: fronting here would rebuild the taskbar
      // (destroying the pressed button, so its click never fires) and
      // clobber the active state their toggle reads. They own focus
      // through their own click handlers.
      if (e.target?.closest?.('.rti-taskbar')) {
        return;
      }
      const win = e.target?.closest?.('.rti-compare-win');
      const key = win?.dataset?.rtiWin;
      if (key) {
        const entry = this.compareWins.get(key);
        if (entry && !entry.minimized) {
          this.focusCompare(key);
        }
        return;
      }
      if (e.target?.closest?.('.rti-all')) {
        this.frontPanel();
        return;
      }
      this.setActive(null);
    };
    doc.addEventListener('mousedown', onPress, true);
    doc.addEventListener('pointerdown', onPress, true);
  }
  /**
   * Brings the main panel above the compare windows (they outgrow its fixed
   * z-index otherwise) and keeps the taskbar chip above everything.
   */
  frontPanel() {
    const {divAll} = TypePanel;
    if (!divAll) {
      return;
    }
    divAll.style.zIndex = String(++this.winZ);
    if (this.taskbar) {
      this.taskbar.style.zIndex = String(this.winZ + 1);
    }
    this.setActive('panel');
    if (this.statsWin) {
      this.statsWin.style.zIndex = String(this.winZ);
    }
  }
  /**
   * Destroys all compare windows (e.g. on Clear: their rows are gone).
   */
  closeAllCompares() {
    for (const key of [...this.compareWins.keys()]) {
      this.closeCompare(key);
    }
  }
  disableTypeChecking() {
    localStorage.setItem('rti-enabled', 'false');
    this.sendEnabledDisabledStateToWorker();
  }
  enableTypeChecking() {
    localStorage.setItem('rti-enabled', 'true');
    this.sendEnabledDisabledStateToWorker();
  }
  report() {
    console.table(this.warnings);
  }
  lastKnownCountWithStatus = '0-true';
  /**
   * Fans one setting out to every known checking context: dead sinks
   * drop one by one instead of aborting the fan-out at the first
   * broken bus.
   * @param {string} action - The setting action, e.g. `checkStats`.
   * @param {*} value - The setting value.
   * @returns {void}
   */
  sendSettingToWorkers(action, value) {
    fanoutToTargets(this.eventSources, workerSettingMessage(action, value));
  }
  sendStrictStateToWorker() {
    this.sendSettingToWorkers('strictNullChecks', options.strictNullChecks);
  }
  sendInfinityStateToWorker() {
    this.sendSettingToWorkers('checkInfinity', options.checkInfinity);
  }
  sendWindowedStateToWorker() {
    this.sendSettingToWorkers('windowedChecks', options.windowedChecks);
  }
  sendMapCheckWindowCapToWorker() {
    this.sendSettingToWorkers('mapCheckWindowCap', options.mapCheckWindowCap);
  }
  sendMapCheckWindowMinTotalMsToWorker() {
    this.sendSettingToWorkers('mapCheckWindowMinTotalMs', options.mapCheckWindowMinTotalMs);
  }
  sendCheckStatsStateToWorker() {
    this.sendSettingToWorkers('checkStats', options.checkStats);
  }
  sendEnabledDisabledStateToWorker() {
    // Problem: First time the worker may not even have started and `this.eventSources.size === 0`
    // So we first know a RTI worker started after receiving the first message from it.
    const {eventSources} = this;
    const key = `${eventSources.size}-${this.inputEnable.checked}`;
    // Only update when either changed.
    if (key === this.lastKnownCountWithStatus) {
      return;
    }
    this.lastKnownCountWithStatus = key;
    // console.log("Update state to eventSources", eventSources, "key", key);
    this.sendSettingToWorkers(this.inputEnable.checked ? 'enable' : 'disable', undefined);
  }
  clear() {
    const {warnings} = this;
    for (const key in warnings) {
      const warning = warnings[key];
      warning.tr.remove();
      delete warnings[key];
    }
    this.eventLog.length = 0;
    this.latestLogByKey = new Map();
    this.loggedReports = 0;
    // Fresh session, fresh numbers: the counter is session state like the
    // rows, or the badge keeps bragging about dead runs while the table
    // only shows the latest ones.
    options.count = 0;
    this.updateErrorCount();
    this.closeAllCompares();
    // Fresh session, fresh reports: without this the checking side keeps
    // sending key-only repeats for cleared rows, which have no row to land
    // on and would never report in full again.
    reportedKeys.clear();
  }
  /**
   * Captures the current stack like the console shows it for warnings,
   * bounded so deep stacks can't bloat the log. Fallback only: first
   * reports carry the checking-side stack (real call site), which
   * `addError` prefers.
   * @returns {string[]} Stack lines, oldest dropped past the cap.
   */
  captureStack() {
    return captureStackLines(this.maxStackFrames);
  }
  /**
   * Switches how the downloaded log folds same-key full reports. The
   * settings-menu select owns the choice: the toolbar Download button stays
   * exactly like main (`Download log`). Unknown modes are ignored: a
   * miswired caller must not blank the log folding. Switching refolds what
   * is already logged, so `full` then `one` still downloads the folded file
   * instead of everything accumulated so far.
   * @param {'one'|'values'|'full'} mode - The log folding to apply.
   * @returns {void}
   */
  setLogMode(mode) {
    if (mode !== 'one' && mode !== 'values' && mode !== 'full') {
      return;
    }
    this.logMode = mode;
    this.eventLog = refoldLogEntries({
      log: this.eventLog,
      mode,
      maxSize: this.maxEventLogSize,
      hitsByKey: readRowHits(this.warnings),
    });
    this.latestLogByKey = latestEntriesByKey(this.eventLog);
    this.selectLogMode.value = mode;
  }
  /**
   * Human- and LLM-oriented header for the downloaded log: not every entry is
   * a bug (strict-null and Infinity hits depend on the settings below), so the
   * header records exactly what produced this file.
   * @returns {object} Meta info for `exportLog`.
   */
  getLogMeta() {
    const pageUrl = typeof location !== 'undefined' ? location.href : undefined;
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : undefined;
    const hints = [
      'This is a RuntimeTypeInspector error log. Each entry in `errors` is one failed runtime type check.',
    ];
    if (this.logMode === 'full') {
      hints.push('Log mode is `full`: every report is logged, so one hot check may appear many times; each entry counts its own firings in `hits`.');
    } else if (this.logMode === 'values') {
      hints.push('Log mode is `values`: entries are deduplicated by `key` (`loc`-`name` plus the reporting runtime) plus the offending value, so one check appears once per distinct value it failed with; `hits` counts the firings folded into each entry.');
    } else {
      hints.push('Log mode is `one`: entries are deduplicated by `key` (`loc`-`name` plus the reporting runtime), so one check appears once with its latest failure; `hits` counts how often it fired.');
    }
    hints.push(
      '`meta.settings` matters: `strictNullChecks: false` means null/undefined pass every type,',
      '`checkInfinity: false` means +-Infinity passes `number`.',
      'Excess keys fail only on fresh object literals, like tsc.',
      '`windowedChecks: true` means map checks ride doubling rescan windows: persistent drift is reported within one window (mapCheckWindowCap checks worst case).',
      '`mapCheckWindowMinTotalMs` is the scan spend budget for those rides: a map whose scans accumulated less validates every check, so `0` means ride without any budget.',
      '`checkStats: false` turns the per call site hotspot recording off.',
      'Those are settings, not bugs.',
      '`meta.rti` identifies the RTI build: version is always present, commit/subject are stamped by `npm run build` (null from unstamped source).',
    );
    if (options.projectVersion === null || options.projectVersion === undefined) {
      hints.push('`meta.projectVersion` is NOT set — pass `projectVersion` to your RTI bundler plugin (rollup/webpack loader option) or call `setProjectVersion(...)` so logs identify the app build.');
    }
    return {
      rti: RTI_INFO,
      projectVersion: options.projectVersion,
      downloadedAt: new Date().toISOString(),
      pageUrl,
      userAgent,
      settings: {
        enabled: options.enabled,
        mode: options.mode,
        strictNullChecks: options.strictNullChecks,
        checkInfinity: options.checkInfinity,
        logSuperfluousProperty: options.logSuperfluousProperty,
        windowedChecks: options.windowedChecks,
        mapCheckWindowCap: options.mapCheckWindowCap,
        mapCheckWindowMinTotalMs: options.mapCheckWindowMinTotalMs,
        checkStats: options.checkStats,
      },
      counts: {
        totalValidations: options.count,
        distinctWarnings: Object.keys(this.warnings).length,
        loggedReports: this.loggedReports,
        events: this.eventLog.length,
        logSize: this.maxEventLogSize,
      },
      llmHint: [...hints,
        'Fix the underlying JSDoc/type or value; `stack` points at the check site, `loc`/`name` at the argument.'].join(' '),
    };
  }
  /**
   * @returns {string} JSON log with `{meta, errors}`, e.g. for AI debugging context.
   */
  exportLog() {
    return JSON.stringify({
      meta: this.getLogMeta(),
      errors: this.eventLog,
    }, null, 2);
  }
  downloadLog() {
    const blob = new Blob([this.exportLog()], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = logFilename(typeof location !== 'undefined' ? location.href : undefined);
    anchor.click();
    URL.revokeObjectURL(url);
  }
  /**
   * Paints a copy-button result. Success only greens the button (text stays
   * put); the mark persists so "did I copy this one already" stays answered.
   * @param {HTMLButtonElement} button - The button to update.
   * @param {boolean} ok - Whether the copy succeeded.
   */
  markCopied(button, ok) {
    if (ok) {
      button.classList.add('rti-copied');
    } else {
      button.textContent = 'Copy failed';
    }
  }
  /**
   * Copies one comparator's content (message, diagnosis, panes) as text.
   * @param {import('./Warning.js').Warning} warnObj - The row to copy.
   * @param {HTMLButtonElement} button - The button to update.
   */
  copyCompare(warnObj, button) {
    button.textContent = 'Copy';
    const result = copyText(compareText(warnObj));
    if (result === true || result === false) {
      this.markCopied(button, result);
    } else {
      result.then((ok) => this.markCopied(button, ok));
    }
  }
  get state() {
    /** @type {object[]} */
    const fullState = [];
    /**
     * @todo I would rather save loc/name because it's less likely to change in future... to keep state URL's alive
     */
    for (const key in this.warnings) {
      const e = this.warnings[key];
      const {state} = e;
      if (state) {
        const {loc, name} = e;
        fullState.push({loc, name, state});
      }
    }
    return fullState;
  }
  /** @type {object|undefined} */
  get stateFromLocation() {
    const arr = location.hash.slice(1).split('&').filter(_ => _.startsWith('typepanel='));
    if (!arr.length) {
      return undefined; // ESLint bs
    }
    const base64 = arr[0].slice(10); // 'typepanel='.length === 10
    const text = decodeBase64(base64);
    const json = JSON.parse(text);
    return json;
  }
  loadState() {
    const json = this.stateFromLocation;
    if (!json) {
      return false;
    }
    const {warnings} = this;
    for (const e of json) {
      const {loc, name, state} = e;
      /** @type {Warning|undefined} */
      let foundWarning;
      for (const key in warnings) {
        const warning = warnings[key];
        if (warning.loc === loc && warning.name === name) {
          foundWarning = warning;
          break;
        }
      }
      // If we didn't find it, create it.
      if (!foundWarning) {
        foundWarning = new Warning('msg', 'value', 'expect', loc, name, () => this.openComparator(foundWarning));
        this.warnedTable?.append(foundWarning.tr);
        warnings[`${loc}-${name}`] = foundWarning;
      }
      foundWarning.state = state;
    }
    this.reorderWarnedRows();
    return true;
  }
  saveState() {
    const str = encodeBase64(JSON.stringify(this.state));
    const map = new Map(location.hash.slice(1).split('&').map(_ => _.split('=')));
    map.set('typepanel', str);
    const hash = [...map].map(_ => _.join('=')).join('&');
    location.hash = hash;
  }
  /**
   * Forgets every stored panel setting (all `rti-*` keys) for a fresh
   * test: the next load behaves like a first visit, with code defaults
   * winning everywhere. Warning states in the URL hash are untouched
   * (that is what Load/Save are for); live `options` are untouched too,
   * only the persisted overrides go.
   * @returns {void}
   * @example
   * localStorage.setItem('rti-window-cap', '256|1024');
   * panel.resetStorage();
   * localStorage.getItem('rti-window-cap'); // null
   */
  resetStorage() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (typeof key === 'string' && key.startsWith('rti-')) {
        keys.push(key);
      }
    }
    for (const key of keys) {
      localStorage.removeItem(key);
    }
  }
  /**
   * Refreshes the Stats toolbar button: plain `Stats` when no check was
   * ever skipped or suppressed, otherwise each nonzero kind named with
   * its own count (`Stats (10 skipped, 20 suppressed)`, either part
   * omitted when zero). Window rides and host-suppressed checks are
   * different phenomena (spend-earning rides versus never-validated
   * suppressions), so the label keeps them separate instead of folding
   * them into one number that reads like the table's Skipped column but
   * is not. Runs on every stats refresh (settings flips, reset, window
   * open), never on a timer.
   * @returns {void}
   */
  updateStatsButton() {
    if (!this.buttonStats) {
      return;
    }
    let rides = 0;
    let suppressed = 0;
    for (const row of getCheckStats()) {
      rides += row.rides;
      suppressed += row.skips;
    }
    const parts = [];
    if (rides > 0) {
      parts.push(`${rides} skipped`);
    }
    if (suppressed > 0) {
      parts.push(`${suppressed} suppressed`);
    }
    this.buttonStats.textContent = parts.length === 0 ? 'Stats' : `Stats (${parts.join(', ')})`;
    this.buttonStats.title = parts.length === 0 ? 'Check stats (hotspots)' : `Check stats (hotspots): ${parts.join(', ')}`;
  }
  updateCheckStats() {
    this.updateStatsButton();
    // The stats table lives inside the pop-out stats window: rebuilding it
    // while hidden burns main-thread time per error arrival (full sort plus
    // node churn per row) for a table nobody can see. Hidden stays cheap —
    // the button label above already carries the live totals — and opening
    // the window rebuilds from the same rows.
    if (!this.checksTable || this.statsWinHidden !== false) {
      return;
    }
    const [, ...stale] = this.checksTable.children;
    for (const row of stale) {
      row.remove();
    }
    const cols = visibleCheckCols();
    const sort = this.checksSort ?? {
      id: 'scanMs',
      desc: true,
    };
    const sortCol = cols.find((col) => col.id === sort.id) ?? cols.find((col) => col.id === 'scanMs');
    const rows = getCheckStats().slice();
    rows.sort((a, b) => {
      const ka = sortCol.get(a);
      const kb = sortCol.get(b);
      if (ka < kb) {
        return sort.desc ? 1 : -1;
      }
      if (ka > kb) {
        return sort.desc ? -1 : 1;
      }
      return a.loc < b.loc ? -1 : 1;
    });
    const [head] = this.checksTable.children;
    if (head) {
      // Rebuilt every time (columns come and go with `windowedChecks`):
      // remove, never reassign, since real `children` is read-only.
      for (const th of [...head.children]) {
        th.remove();
      }
      // Clicking a header sorts by that column, clicking again flips the
      // direction; the arrow shows the active column and way.
      for (const col of cols) {
        const active = this.checksSort?.id === col.id;
        const label = active ? `${col.head} ${this.checksSort.desc ? '▼' : '▲'}` : col.head;
        const th = Th({
          textContent: label,
          title: col.title,
          dataset: {
            sort: col.id,
          },
        });
        th.onclick = () => {
          if (this.checksSort?.id === col.id) {
            this.checksSort = {
              id: col.id,
              desc: !this.checksSort.desc,
            };
          } else {
            this.checksSort = {
              id: col.id,
              desc: col.id !== 'loc',
            };
          }
          this.updateCheckStats();
        };
        head.append(th);
      }
    }
    const timeTitle = 'Zero time with real work means the clock could not see it, not that it was free: each single check ran below one clock tick. Totals above zero would show; the slowest column bounds the single cost.';
    const fmtMs = (v) => {
      if (v <= 0) {
        return '0µs';
      }
      if (v < 0.5) {
        return (v * 1000).toFixed(1) + 'µs';
      }
      if (v < 10) {
        return v.toFixed(2) + 'ms';
      }
      return v.toFixed(1) + 'ms';
    };
    for (const row of rows) {
      const cells = cols.map((col) => {
        if (col.id === 'loc') {
          const locBtn = Button({
            textContent: row.loc,
            title: `${row.loc} (click: call stack, copy)`,
            onclick: () => {
              try {
                copyText(row.loc);
              } catch (unused) {
              // ignore copy failure
              }
              try {
                console.log('RTI checkStats loc:', row.loc);
                if (row.stack) {
                  console.log(row.stack);
                }
              } catch (unused) {
              // ignore logging failure
              }
              this.showLocDetail(row);
            },
          });
          return Td({}, locBtn);
        }
        if (col.id === 'skipPct') {
          const total = row.rides + row.scans;
          return Td({
            textContent: total === 0 ? '—' : ((row.rides / total) * 100).toFixed(1) + '%',
          });
        }
        const v = col.get(row);
        if (typeof v === 'number' && col.id.endsWith('Ms')) {
          // Honest zeros: a time cell is only "0µs" when its own counter
          // ran but measured nothing. When the counter never ran, the
          // dash says "no data" instead of pretending a measurement.
          // Walk columns key off total walks, check columns off checks.
          const ran = col.id === 'checkMs' || col.id === 'maxCheckMs' ? row.checks > 0 : containerWalks(row) > 0;
          if (!ran) {
            return Td({
              textContent: '—',
            });
          }
          if (v <= 0) {
            return Td({
              textContent: '0µs',
              title: timeTitle,
            });
          }
          return Td({
            textContent: fmtMs(v),
          });
        }
        return Td({
          textContent: String(v),
        });
      });
      this.checksTable.append(Tr({}, ...cells));
      if (this.checksDetailLoc === row.loc) {
        this.checksTable.append(Tr(
          {
            className: 'rti-checks-loc-detail',
          },
          Td(
            {
              colSpan: String(cols.length),
            },
            Pre({
              textContent: `${row.loc}\n\n${row.stack || '(no call stack was captured for this loc)'}`,
            }),
          ),
        ));
      }
    }
  }
  /**
   * Toggles the inline call stack row under a loc: clicking a loc inserts
   * its stack right where the click happened, clicking again removes it.
   * Only one detail row is ever open, so the table cannot fill with them.
   * @param {import('./checkStats.js').CheckStatsRow} row - Stats row of the clicked loc.
   */
  showLocDetail(row) {
    this.checksDetailLoc = this.checksDetailLoc === row.loc ? null : row.loc;
    this.updateCheckStats();
  }
  /**
   * Closes the inline call stack row (stats rebuilds start fresh).
   */
  hideLocDetail() {
    this.checksDetailLoc = null;
  }
  updateErrorCount() {
    const {count} = options;
    this.spanErrors.innerText = `Type validation errors: ${count}`;
    const title = `Runtime Type Inspector v${RTI_INFO.version}`;
    this.titleText.textContent = count ? `${title} (${count})` : title;
    this.titleText.title = `RTI v${RTI_INFO.version}`;
    if (this.taskbarRti) {
      this.taskbarRti.textContent = count ? `RTI (${count} error${count === 1 ? '' : 's'})` : 'RTI';
    }
  }
  get eventSources() {
    /** @type {Set<EventTarget | MessageEventSource>} */
    const eventSources = new Set();
    const {warnings} = this;
    for (const key in warnings) {
      const warning = warnings[key];
      if (warning.eventSource) {
        eventSources.add(warning.eventSource);
      }
    }
    return eventSources;
  }
  /**
   * @param {MessageEventRTI} event - The event from Worker, IFrame or own window.
   */
  addError(event) {
    const {
      value,
      expect,
      loc,
      name,
      valueToString,
      strings,
      extras = [],
      key: eventKey,
      repeat,
      stack,
      source,
    } = event.data;
    // Rows are keyed per reporting runtime: two registries can hold
    // different shapes behind the same `loc-name` (worker, iframe, or a
    // version mix on one page), and merging them would attribute one
    // registry's failures to the other's types. Same-runtime traffic keeps
    // the bare key, so the common single-registry page renders and dedups
    // exactly like before.
    const key = panelMessageKey(eventKey, source, options.runtimeId);
    if (repeat) {
      // Checking-side dedup: the full report already sits under this key,
      // so only the hit count advances by the coalesced delta — no value,
      // no log churn. The totals counter needs no touch: the checking side
      // already incremented it once per failure before the tick was noted.
      // Unknown keys (panel reloaded after the report) have no row to bump.
      const bumped = applyRepeatDelta(this.warnings, event.data, options.runtimeId);
      if (bumped === null) {
        this.updateErrorCount();
        return;
      }
      // The folded log entry stays truthful: the latest fold for the key
      // absorbs the coalesced delta, so each entry reports its own firings.
      const folded = findLogEntry(this.eventLog, bumped);
      if (folded !== undefined) {
        folded.hits = (folded.hits ?? 0) + repeatTickCount(event.data);
      }
      this.updateErrorCount();
      return;
    }
    // Item 1: Loc/Name already have their own table columns, so the Message
    // column shows only the detail (`strings`) instead of repeating them.
    const detail = strings.join(' ').trim();
    const msg = `${loc}> The '${name}' argument has an invalid type.${detail ? ` ${detail}` : ''}`;
    this.updateErrorCount();
    // Keep a capped, serializable log for download/AI context. Recorded
    // first so a UI rendering failure below can't lose the error. Values
    // are snapshotted bounded instead of referenced, so later mutation and
    // unserializable shapes can't corrupt the log. How same-key ("samish")
    // full reports land depends on `logMode`: `one` folds every re-report
    // into the stored entry in place, `values` folds per distinct offending
    // value (cycling back to a seen value reuses its slot), `full` logs
    // every report unfolded. The fold inherits the accumulated `hits`, and
    // each firing adds one below, so an entry counts its own reports.
    // Prefer the checking-side stack (real call site, captured synchronously
    // at the check); fall back to a local capture for senders that predate
    // it (indexed-access/division warnings) or run older runtimes.
    const record = {
      timestamp: Date.now(),
      loc,
      name,
      key,
      source,
      expect,
      value: stringifyValue(value),
      valueToString,
      messages: [...strings],
      detail,
      message: msg,
      stack: stack ?? this.captureStack(),
    };
    let stored;
    if (this.logMode === 'full') {
      this.eventLog.push(record);
      this.latestLogByKey.set(key, record);
      evictLogOverflow(this.eventLog, this.maxEventLogSize, new Set(this.latestLogByKey.values()));
      stored = record;
    } else {
      const variant = this.logMode === 'values' ? valueToString : undefined;
      stored = upsertLogEntry(this.eventLog, record, this.maxEventLogSize, variant);
      this.latestLogByKey.set(key, stored);
    }
    this.loggedReports++;
    let warnObj = this.warnings[key];
    if (!warnObj) {
      warnObj = new Warning(
        detail || msg,
        value,
        expect,
        loc,
        name,
        () => this.openComparator(warnObj),
        // The checking side arms breakpoints under the bare `loc-name`
        // key, so the row carries which key to arm however it is stored
        // here (foreign registries suffix the panel key with `@source`).
        eventKey,
      );
      // Foreign registries tag the Loc cell with their short source id, so
      // rows from a worker/iframe/version mix read as attributed instead of
      // blended. Local rows keep the bare loc (and every existing spec).
      if (source !== undefined && source !== options.runtimeId) {
        warnObj.td_location.textContent = `${loc} @${source}`;
      }
      this.warnedTable?.append(warnObj.tr);
      this.warnings[key] = warnObj;
    }
    warnObj.onCompare = () => this.openComparator(warnObj);
    warnObj.event = event;
    warnObj.hits++;
    stored.hits = (stored.hits ?? 0) + 1;
    warnObj.warn(msg, {expect, value, valueToString}, ...extras);
    refreshWarning(warnObj, {
      value,
      expect,
      msg: detail || msg,
      strings,
    });
    this.reorderWarnedRows();
    this.updateCheckStats();
  }
  /**
   * Paints the sortable error header: clickable columns show their sort
   * id, the active one carries an arrow, clicks sort by the column and
   * click again to flip. Action columns stay plain text.
   * @returns {void}
   */
  applyWarnedSort() {
    if (!this.warnedTable) {
      return;
    }
    const [head] = this.warnedTable.children;
    if (!head) {
      return;
    }
    for (const th of [...head.children]) {
      th.remove();
    }
    for (const desc of ['Hide', 'Debug']) {
      head.append(createTableHead(desc));
    }
    const sort = this.warnedSort;
    for (const col of WARNED_SORT_COLS) {
      const active = sort?.id === col.id;
      const label = active ? `${col.head} ${sort.desc ? '▼' : '▲'}` : col.head;
      const th = Th({
        textContent: label,
        dataset: {
          sort: col.id,
        },
      });
      th.onclick = () => {
        if (this.warnedSort?.id === col.id) {
          this.warnedSort = {
            id: col.id,
            desc: !this.warnedSort.desc,
          };
        } else {
          this.warnedSort = {
            id: col.id,
            desc: col.id !== 'loc',
          };
        }
        this.applyWarnedSort();
        this.reorderWarnedRows();
      };
      head.append(th);
    }
    head.append(createTableHead('Inspect'));
  }
  /**
   * Reorders the error rows in the table to match the current sort, or
   * arrival order when no sort is active. New rows append in arrival
   * order and settle into place here, so a sort survives the next error.
   * @returns {void}
   */
  reorderWarnedRows() {
    if (!this.warnedTable) {
      return;
    }
    const sort = this.warnedSort;
    if (!sort) {
      for (const key in this.warnings) {
        const {tr} = this.warnings[key];
        tr.remove();
        this.warnedTable.append(tr);
      }
      return;
    }
    const rows = Object.values(this.warnings);
    rows.sort((a, b) => {
      const keyA = warnedSortKey(a, sort.id);
      const keyB = warnedSortKey(b, sort.id);
      if (keyA < keyB) {
        return sort.desc ? 1 : -1;
      }
      if (keyA > keyB) {
        return sort.desc ? -1 : 1;
      }
      const locA = `${a.loc}-${a.name}`;
      const locB = `${b.loc}-${b.name}`;
      return locA < locB ? -1 : 1;
    });
    // The fake DOM in specs duplicates an attached node on append (the
    // browser moves it), so detach every row first: appends then land in
    // sorted order in both worlds.
    const table = this.warnedTable;
    for (const warnObj of Object.values(this.warnings)) {
      warnObj.tr.remove();
    }
    for (const warnObj of rows) {
      table.append(warnObj.tr);
    }
  }
  /**
   * @param {MessageEventRTI} event - The event from Worker, IFrame or own window.
   */
  deleteBreakpoint(event) {
    const {key} = event.data;
    const warnObj = this.warnings[key];
    if (!warnObj) {
      console.warn("warnObj doesn't exist", {key});
      return;
    }
    warnObj.dbg = false;
  }
  /**
   * @param {MessageEventRTI} event - The event from Worker, IFrame or own window.
   */
  addBreakpoint(event) {
    console.warn('TypePanel#addBreakpoint> Not adding breakpoints for UI via messages, event', event);
  }
  /**
   * @param {MessageEventRTI} event - The event from Worker, IFrame or own window.
   */
  handleEvent(event) {
    // Pre-singleton pages may hold leaked instances (each re-eval registered
    // another window listener): only the current panel processes messages.
    if (TypePanel.instance !== this) {
      return;
    }
    // Same object twice is miswiring, not news: say so once (warn, don't
    // change delivery — the sender owns the fix, like the fork's redundant
    // `parent` forward), then process normally.
    if (event === this.lastEvent) {
      if (!this.warnedDuplicate) {
        this.warnedDuplicate = true;
        console.warn('TypePanel#handleEvent> duplicate delivery: one message arrived twice, check for a redundant message forward (e.g. parent === window).');
      }
    }
    this.lastEvent = event;
    // Unknown actions used to throw `this[action] is not a function`, taking
    // down the whole dispatch (e.g. worker-destined settings forwarded by a
    // host): warn and ignore instead, like the checking side already does
    // for unhandled action/destination combos.
    const {action} = event.data ?? {};
    const handlers = new Map([
      ['addError', (evt) => this.addError(evt)],
      ['deleteBreakpoint', (evt) => this.deleteBreakpoint(evt)],
      ['addBreakpoint', (evt) => this.addBreakpoint(evt)],
    ]);
    dispatchUiAction(event, handlers, ({
      action: unknown,
    }) => {
      console.warn('TypePanel#handleEvent> unknown action, ignoring.', {
        action: unknown,
      });
    });
    // Could be anywhere we know that a new worker is sending RTI messages.
    this.sendEnabledDisabledStateToWorker();
  }
}
export {
  niceDiv,
  TypePanel,
  refreshWarning,
  storedMapCheckWindowCap,
  storedMapCheckWindowMinTotalMs,
  storedMaxEventLogSize,
  storedNumberKnob,
  rememberNumberKnob,
};
