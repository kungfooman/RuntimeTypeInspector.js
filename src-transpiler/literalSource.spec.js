import {validateType     } from '../src-runtime/validateType.js';
import {expandType       } from './expandType.js';
import {expandTypeBabelTS} from './expandTypeBabelTS.js';
import {expandTypeDepFree} from './expandTypeDepFree.js';
import {literalSource    } from './literalSource.js';
// Only escapes change: plain literals and other type source stay as written.
function testOnlyEscapesChange() {
  const escaped = literalSource("'it\\'s'");
  const plain = literalSource('"a"');
  const other = literalSource('a\\b');
  return escaped === "'it's'" && plain === '"a"' && other === 'a\\b';
}
// A literal type stands for its text, so the value `it's` matches and the
// raw spelling with its backslash does not, whichever parser read the type.
function testLiteralMatchesItsText() {
  return [expandType, expandTypeBabelTS, expandTypeDepFree].every((expand) => {
    const type = expand("'it\\'s' | 'x\\ty'");
    const check = (value) => validateType(value, type, 'test', 'x', true, () => undefined, 0);
    return check("it's") && check('x\ty') && !check("it\\'s");
  });
}
// Escaped keys and escaped literals must name the same property.
function testLiteralFindsKey() {
  return [expandType, expandTypeBabelTS, expandTypeDepFree].every((expand) => {
    const type = expand("Pick<{'it\\'s': number, a: number}, 'it\\'s'>");
    const check = (value) => validateType(value, type, 'test', 'x', true, () => undefined, 0);
    return check({
      "it's": 1,
    }) && !check({
      "it's": 'text',
    }) && !check({
      a: 1,
    });
  });
}
export const tests = [
  testOnlyEscapesChange,
  testLiteralMatchesItsText,
  testLiteralFindsKey,
];
