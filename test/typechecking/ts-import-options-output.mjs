
/**
 * Option types live in a TypeScript file while the implementation stays
 * JavaScript: the transpiler follows the JSDoc `@import` to the `.ts`
 * file (the same `./x.js` to `./x.ts` fallback tsc uses), harvests the
 * requested interfaces with their same-file heritage, and registers them
 * like own-file typedefs. Every throwing call carries `@ts-expect-error`,
 * so a tsc-strict run is green if and only if each directive is consumed
 * and nothing else errors; `*-errors.json` pins the same sequence for RTI.
 */
/** @import {GadgetOptions} from './ts-import-options-types.js' */

/**
 * @template {GadgetOptions} [O=GadgetOptions]
 */
export class Gadget {
  
  /**
   * @param {NoInfer<Partial<O>>} [options]
   */
  constructor(options) {
    const rtiTemplates = {
      "O": "GadgetOptions"
    };
    if (!inspectTypeWithTemplates(options, {
      "type": "reference",
      "name": "NoInfer",
      "args": [
        {
          "type": "reference",
          "name": "Partial",
          "args": [
            "O"
          ]
        }
      ],
      "optional": true
    }, 'Gadget#constructor', 'options', rtiTemplates)) {
      youCanAddABreakpointHere();
    }
    this.options = options;
  }
}
registerClass(Gadget, 'Gadget');
const gadget = new Gadget({
  maxZoom: 19,
  label: 'inherited through extends'
});
console.log('ok', JSON.stringify(gadget.options));
// @ts-expect-error: maxZoom is a number, not a string

const bad = new Gadget({
  maxZoom: 'far'
});
console.log('built', JSON.stringify(bad.options));
