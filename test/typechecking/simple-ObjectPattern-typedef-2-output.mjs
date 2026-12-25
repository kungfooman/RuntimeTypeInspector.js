
/**
 * @param {PretrainedOptions} [something] Optional parameters.
 */
function test({
  revision = inspectDefault('main', {
    "type": "atom",
    "atomType": "PretrainedOptions",
    "optional": true
  }, ["revision"], 'test', 'something'),
} = inspectDefault({}, {
  "type": "atom",
  "atomType": "PretrainedOptions",
  "optional": true
}, [], 'test', 'something')) {
  if (!inspectType(arguments[0], {
    "type": "atom",
    "atomType": "PretrainedOptions",
    "optional": true
  }, 'test', 'something')) {
    youCanAddABreakpointHere();
  }
  return revision;
}
registerClass(test, 'test');
const ret = test();
console.log('ret', ret);
