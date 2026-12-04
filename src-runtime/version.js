/**
 * Build meta info: one plain object, rewritten by `node sync-version.js`
 * (which `npm run build` runs first). No placeholders, no environment
 * sniffing — importable everywhere the runtime runs: browsers, workers,
 * iframes, REPL, node tests, and foreign bundles that vendor RTI source
 * with their own pipeline.
 */
const RTI_INFO = {
  "version": "6.0.0",
  "commit": "f8d7988c07a9c651a659af66b1a245cab3228256",
  "subject": "Pin holey `new Array(n)` rejection with out-param fixture",
};
export {RTI_INFO};
