/**
 * Build meta info: one plain object, rewritten by `node sync-version.js`
 * (which `npm run build` runs first). No placeholders, no environment
 * sniffing — importable everywhere the runtime runs: browsers, workers,
 * iframes, REPL, node tests, and foreign bundles that vendor RTI source
 * with their own pipeline.
 */
const RTI_INFO = {
  "version": "6.0.0",
  "commit": "db8de31dc1fb78e75b59af8f4515917c2d432b5a",
  "subject": "Merge main into fix-minified-bundle-identity (pick up #332 excess-property checking)",
};
export {RTI_INFO};
