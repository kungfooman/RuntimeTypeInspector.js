// Node module hooks for the specs: the pages import the runtime by its
// package name, which the browser maps to the working tree through an
// import map. Node would find the published copy in repl/node_modules
// instead, so this hook sends the name to the working tree as well, and the
// specs test the same runtime the pages load.
const runtimeUrl = new URL('../../src-runtime/index.js', import.meta.url).href;
export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@runtime-type-inspector/runtime') {
    return {url: runtimeUrl, shortCircuit: true};
  }
  return nextResolve(specifier, context);
}
