import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { validateConfig } from 'src/config/validateConfig';
import { runStowline } from 'src/run/runStowline';

function makeRepo(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stowline-'));
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  return { root, files: Object.keys(files) };
}

const config = validateConfig({ include: ['src/'] });
const legacy = 'export function somethingElse() {}';
const baselineOf = (root: string): unknown => JSON.parse(fs.readFileSync(path.join(root, 'stowline-baseline.json'), 'utf8'));

test('adopting freezes current violations; a new one then fails', () => {
  const { root, files } = makeRepo({ 'src/legacy.ts': legacy, 'src/good.ts': 'export function good() {}' });
  assert.equal(runStowline({ root, config, mode: 'check', files }).exitCode, 1);
  assert.equal(runStowline({ root, config, mode: 'update', allowNew: true, files }).exitCode, 0);
  assert.deepEqual(baselineOf(root), ['file-name src/legacy.ts']);
  assert.equal(runStowline({ root, config, mode: 'check', files }).exitCode, 0);

  fs.writeFileSync(path.join(root, 'src/fresh.ts'), legacy);
  const result = runStowline({ root, config, mode: 'check', files: [...files, 'src/fresh.ts'] });
  assert.equal(result.exitCode, 1);
  assert.match(result.output, /src\/fresh\.ts {2}\[file-name: somethingElse\]/);
});

test('update without --allow-new only drops fixed entries and fails on new ones', () => {
  const { root, files } = makeRepo({ 'src/legacy.ts': legacy, 'src/other.ts': legacy });
  runStowline({ root, config, mode: 'update', allowNew: true, files });
  fs.writeFileSync(path.join(root, 'src/legacy.ts'), 'export function legacy() {}');
  const checked = runStowline({ root, config, mode: 'check', files });
  assert.equal(checked.exitCode, 0);
  assert.match(checked.output, /1 baseline entries are fixed/);
  assert.equal(runStowline({ root, config, mode: 'update', files }).exitCode, 0);
  assert.deepEqual(baselineOf(root), ['file-name src/other.ts']);

  fs.writeFileSync(path.join(root, 'src/new.ts'), legacy);
  assert.equal(runStowline({ root, config, mode: 'update', files: [...files, 'src/new.ts'] }).exitCode, 1);
  assert.deepEqual(baselineOf(root), ['file-name src/other.ts']);
});

test('report and json list every violation', () => {
  const { root, files } = makeRepo({ 'src/legacy.ts': legacy });
  assert.match(runStowline({ root, config, mode: 'report', files }).output, /file-name \(1\)/);
  assert.deepEqual(JSON.parse(runStowline({ root, config, mode: 'json', files }).output), [{ rule: 'file-name', file: 'src/legacy.ts', detail: 'somethingElse' }]);
});

test('a malformed baseline fails instead of passing everything', () => {
  const { root, files } = makeRepo({ 'src/legacy.ts': legacy, 'stowline-baseline.json': '{"a":1}' });
  assert.throws(() => runStowline({ root, config, mode: 'check', files: files.filter(file => file.endsWith('.ts')) }), /JSON array of strings/);
});
