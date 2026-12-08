/**
 * Renders an object type across lines with two-space indents, because the
 * dig header `{ title: string; completed: boolean; }` reads as one dense
 * line while the expanded form shows the shape at a glance. Only a real
 * object breaks: primitives keep their names even though apparent members
 * like the String methods exist, and unions, intersections, tuples, arrays,
 * functions and empty objects stay inline, so lists never explode
 * vertically. Each property breaks only when it is a bag itself.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {import('typescript').Type} type - The type to render.
 * @param {number} depth - The current indent level.
 * @returns {string} The pretty type string.
 * @example
 * prettyTypeString(ts, checker, objectType, 0); // returns '{\n  title: string;\n}'
 */
import {expandedTypeString} from './expandedTypeString.js';
import {isReadonlyArrayType} from './isReadonlyArrayType.js';
export function prettyTypeString(ts, typeChecker, type, depth) {
  const properties = type.getProperties();
  const isTuple = ((type.objectFlags & ts.ObjectFlags.Tuple) !== 0);
  const isComposite = type.isUnion() || type.isIntersection() || isTuple;
  const readonlyArray = isReadonlyArrayType(ts, typeChecker, type);
  const isCollection = readonlyArray || typeChecker.isArrayType(type);
  const isCallable = type.getCallSignatures().length > 0;
  const isObject = (type.flags & ts.TypeFlags.Object) !== 0;
  const isPlain = isComposite === false && isCollection === false && isCallable === false;
  const isBreakable = isObject && isPlain;
  if (isBreakable === false || properties.length === 0) {
    return expandedTypeString(ts, type, typeChecker, false, 0);
  }
  const pad = '  '.repeat(depth);
  const lines = properties.map((property) => {
    const propertyType = typeChecker.getTypeOfSymbol(property);
    const rendered = prettyTypeString(ts, typeChecker, propertyType, depth + 1);
    return pad + '  ' + property.name + ': ' + rendered + ';';
  });
  return '{\n' + lines.join('\n') + '\n' + pad + '}';
}
