import {parseJsdocImports} from './parseJsdocImports.js';
// The named form yields each name with its source, so the harvester
// knows exactly which typedefs the file asks for.
function testNamedImport() {
  const [entry] = parseJsdocImports("* @import {A, B} from './types.js'");
  return entry.names.join(',') === 'A,B' && entry.source === './types.js';
}
// Multi-line name lists read as one line: the names join across the
// break exactly like a single-line import (comment values never carry
// the closing terminator, so none is present here either).
function testMultilineImport() {
  const [entry] = parseJsdocImports("* @import {A,\n *    B} from './types.js' ");
  return entry.names.join(',') === 'A,B' && entry.source === './types.js';
}
// Default and namespace forms carry no bare names: their members arrive
// qualified (`lib.X`), so there is nothing to harvest and no entry.
function testDefaultAndNamespaceYieldNothing() {
  const entries = parseJsdocImports("* @import Foo from './foo.js'\n* @import * as lib from './lib.js'");
  return entries.length === 0;
}
// A missing source or an empty name list stays unresolved exactly like
// today: the entry is dropped instead of guessing.
function testMalformedEntriesDropped() {
  const entries = parseJsdocImports('* @import {A}\n* @import {} from \'./empty.js\'');
  return entries.length === 0;
}
export const tests = [
  testNamedImport,
  testMultilineImport,
  testDefaultAndNamespaceYieldNothing,
  testMalformedEntriesDropped,
];
