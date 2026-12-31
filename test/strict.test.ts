import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { validateConfig } from 'src/config/validateConfig';
import { findViolations } from 'src/rules/findViolations';
import { runStowline } from 'src/run/runStowline';

const layers = [{ target: 'src/api/', forbid: ['src/db/', 'src/jobs/'] }];
const loose = validateConfig({ layers });
const strict = validateConfig({ layers, strict: true });

test('strict checks the shape of a file that exports through a local export list', () => {
  const text = 'function a() {}\nconst Kinds = { A: 1 } as const;\ntype Other = string;\nexport { a, Kinds };\nexport type { Other };';
  assert.deepEqual(findViolations('src/createSale.ts', text, loose), []);
  assert.deepEqual(findViolations('src/createSale.ts', text, strict), [
    ['constant-folder', 'Kinds'],
    ['file-name', 'a'],
    ['mixed-types', 'Other'],
  ]);
  assert.deepEqual(findViolations('src/createSale.ts', 'function build() {}\nexport { build as createSale };', strict), []);
});

test('strict keeps barrels, re-exported imports and default exports as they are', () => {
  assert.deepEqual(findViolations('src/sales.ts', "export * from 'src/createSale';", strict), []);
  assert.deepEqual(findViolations('src/sales.ts', "import { createSale } from 'src/createSale';\nexport { createSale };", strict), []);
  assert.deepEqual(findViolations('src/sales.ts', 'function Card() {}\nexport { Card as default };', strict), []);
});

test('strict sees require, import equals and import types across a layer', () => {
  for (const text of [
    "const x = require('src/db/a');\nexport function getSale() { return x; }",
    "import x = require('src/db/a');\nexport function getSale() { return x; }",
    "export function getSale(): import('src/db/a').A | undefined { return undefined; }",
  ]) {
    assert.deepEqual(findViolations('src/api/getSale.ts', text, loose), []);
    assert.deepEqual(findViolations('src/api/getSale.ts', text, strict), [['layer-imports', 'src/db/']]);
  }
});

test('strict resolves relative and aliased imports inside one app of a monorepo', () => {
  const app = { layers: [{ target: 'apps/server/src/api/', forbid: ['src/db/'] }], aliases: { '@x/server/': 'apps/server/src/' }, rules: { 'relative-imports': 'off' } };
  const file = 'apps/server/src/api/getSale.ts';
  for (const specifier of ['../db/a', '@x/server/db/a']) {
    const text = `import { a } from '${specifier}';\nexport function getSale() { return a; }`;
    assert.deepEqual(findViolations(file, text, validateConfig(app)), []);
    assert.deepEqual(findViolations(file, text, validateConfig({ ...app, strict: true })), [['layer-imports', 'src/db/']]);
  }
  assert.deepEqual(findViolations(file, "import { a } from '../../../web/src/db/a';\nexport function getSale() { return a; }", validateConfig({ ...app, strict: true })), []);
});

test('strict freezes each forbidden layer on its own, so a legacy file cannot add another', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stowline-strict-'));
  const file = 'src/api/getSale.ts';
  const write = (imports: string) => {
    fs.writeFileSync(path.join(root, file), `${imports}\nexport function getSale() {}`);
  };
  fs.mkdirSync(path.join(root, 'src/api'), { recursive: true });
  for (const [config, exitCode, key] of [
    [loose, 0, `layer-imports ${file}`],
    [strict, 1, `layer-imports:src/db/ ${file}`],
  ] as const) {
    write("import 'src/db/a';");
    runStowline({ root, config, mode: 'update', allowNew: true, files: [file] });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, 'stowline-baseline.json'), 'utf8')), [key]);
    assert.equal(runStowline({ root, config, mode: 'check', files: [file] }).exitCode, 0);
    write("import 'src/db/a';\nimport 'src/jobs/b';");
    const result = runStowline({ root, config, mode: 'check', files: [file] });
    assert.equal(result.exitCode, exitCode);
    if (exitCode === 1) assert.match(result.output, /getSale\.ts {2}\[layer-imports: src\/jobs\/\]/);
  }
});

test('strict must be a boolean', () => {
  assert.throws(() => validateConfig({ strict: 'yes' }), /strict/);
});
