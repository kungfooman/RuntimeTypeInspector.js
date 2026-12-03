import {existsSync, mkdirSync, rmSync, writeFileSync} from 'fs';
import {join      } from 'path';
import {expandType} from './expandType.js';
import {harvestTsTypedefs, resolveTsImport} from './harvestTsTypedefs.js';
/**
 * Stages a scratch `.ts` file plus an importing `.mjs` under `./tmp`,
 * so the harvester resolves exactly like it does for real projects.
 * @param {string} tag - Unique name for this case.
 * @param {string} tsSource - The TypeScript file content.
 * @returns {{fromFile: string, cleanup: () => void}} The importer path and its remover.
 */
function stageTsCase(tag, tsSource) {
  const dir = join('tmp', `harvest-ts-${tag}`);
  mkdirSync(
    dir,
    {
      recursive: true,
    },
  );
  writeFileSync(join(dir, 'types.ts'), tsSource);
  writeFileSync(join(dir, 'entry.mjs'), '// entry\n');
  return {
    fromFile: join(dir, 'entry.mjs'),
    cleanup() {
      rmSync(
        dir,
        {
          recursive: true,
          force: true,
        },
      );
    },
  };
}
// The `./types.js` specifier falls back to `./types.ts` when no
// JavaScript file exists, mirroring how tsc resolves the same import.
function testJsSpecifierFallsBackToTs() {
  const {fromFile, cleanup} = stageTsCase('fallback', 'export interface A {\n  n?: number;\n}\n');
  try {
    const resolved = resolveTsImport(fromFile, './types.js');
    const found = resolved !== undefined && existsSync(resolved);
    const isTs = resolved !== undefined && resolved.endsWith('types.ts');
    return found && isTs;
  } finally {
    cleanup();
  }
}
// Bare packages never touch the filesystem: only relative specifiers
// resolve, so `lodash` stays unresolved exactly like today.
function testBarePackagesStayUnresolved() {
  const {fromFile, cleanup} = stageTsCase('bare', 'export interface A {\n  n?: number;\n}\n');
  try {
    return resolveTsImport(fromFile, 'lodash') === undefined;
  } finally {
    cleanup();
  }
}
// Harvested names keep their heritage: `Child extends Base` registers
// both shapes, so the intersection member resolves at runtime.
function testHarvestClosesHeritage() {
  const {fromFile, cleanup} = stageTsCase('heritage', 'export interface Base {\n  a?: number;\n}\nexport interface Child extends Base {\n  b?: string;\n}\n');
  try {
    const query = {
      fromFile,
      source: './types.js',
      names: ['Child'],
    };
    const {typedefs} = harvestTsTypedefs(query, expandType);
    return typedefs.Child !== undefined && typedefs.Base !== undefined;
  } finally {
    cleanup();
  }
}
// Unrequested names stay out: harvesting `Child` alone never registers
// an unrelated interface from the same file.
function testHarvestSkipsUnrequested() {
  const {fromFile, cleanup} = stageTsCase('skip', 'export interface Child {\n  b?: string;\n}\nexport interface Other {\n  z?: number;\n}\n');
  try {
    const query = {
      fromFile,
      source: './types.js',
      names: ['Child'],
    };
    const {typedefs} = harvestTsTypedefs(query, expandType);
    return typedefs.Child !== undefined && typedefs.Other === undefined;
  } finally {
    cleanup();
  }
}
// A missing file fails closed with empty records: the import stays
// unresolved and validation behaves exactly like before the harvest.
function testMissingFileHarvestsNothing() {
  const query = {
    fromFile: join('tmp', 'nope', 'entry.mjs'),
    source: './ghost.js',
    names: ['Ghost'],
  };
  const {typedefs, typedefTemplates} = harvestTsTypedefs(query, expandType);
  return Object.keys(typedefs).length === 0 && Object.keys(typedefTemplates).length === 0;
}
export const tests = [
  testJsSpecifierFallsBackToTs,
  testBarePackagesStayUnresolved,
  testHarvestClosesHeritage,
  testHarvestSkipsUnrequested,
  testMissingFileHarvestsNothing,
];
