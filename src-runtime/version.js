/**
 * Build meta info: one plain object, rewritten by `node sync-version.js`
 * (which `npm run build` runs first). No placeholders, no environment
 * sniffing — importable everywhere the runtime runs: browsers, workers,
 * iframes, REPL, node tests, and foreign bundles that vendor RTI source
 * with their own pipeline.
 */
const RTI_INFO = {
  "version": "6.0.0",
  "commit": "f651286b2f7296aea961ba20c1456ac86fd2517f",
  "subject": "UI with version visibility and sortable error table, move Load/Save buttons out of settings (#334)",
};
export {RTI_INFO};
