// Runs every lib spec. The runtime resolve hook must be registered before
// the spec modules link, because linking already resolves their imports,
// so the suites load dynamically after it.
import {register} from 'node:module';
register('./runtimeHooks.mjs', import.meta.url);
await import('./spec-suites.mjs');
