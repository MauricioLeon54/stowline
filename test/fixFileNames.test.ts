import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { validateConfig } from 'src/config/validateConfig';
import { fixFileNames } from 'src/fix/fixFileNames';

function makeGitRepo(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stowline-fix-'));
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  execFileSync('git', ['init', '-q'], { cwd: root });
  return root;
}

const config = validateConfig({ include: ['src/'] });
const read = (root: string, file: string) => fs.readFileSync(path.join(root, file), 'utf8');

test('renames a single-export file after its export and rewrites alias, relative, .js and Vue importers', () => {
  const root = makeGitRepo({
    'src/sale/sales.ts': 'export function createSale() {}',
    'src/api/createSaleApi.ts': "import { createSale } from 'src/sale/sales';\nexport function createSaleApi() { createSale(); }",
    'src/sale/other.ts': "import { createSale } from './sales.js';\nexport const other = createSale;",
    'src/components/Sale.vue': '<script setup lang="ts">\nimport { createSale } from \'src/sale/sales\';\n</script>',
    'test/sales.test.ts': "jest.mock('src/sale/sales');\nconst untouched = 'src/sale/salesReport';",
    'stowline-baseline.json': JSON.stringify(['file-name src/sale/sales.ts', 'mixed-types src/sale/sales.ts', 'file-name src/sale/other.ts']),
  });
  const result = fixFileNames({ root, config, files: ['src/sale/sales.ts', 'src/sale/other.ts', 'src/api/createSaleApi.ts'], isDryRun: false });

  assert.match(result.output, /src\/sale\/sales\.ts → src\/sale\/createSale\.ts \(4 imports\)/);
  assert.ok(fs.existsSync(path.join(root, 'src/sale/createSale.ts')));
  assert.ok(!fs.existsSync(path.join(root, 'src/sale/sales.ts')));
  assert.match(read(root, 'src/api/createSaleApi.ts'), /from 'src\/sale\/createSale'/);
  assert.match(read(root, 'src/sale/other.ts'), /from '\.\/createSale\.js'/);
  assert.match(read(root, 'src/components/Sale.vue'), /from 'src\/sale\/createSale'/);
  assert.equal(read(root, 'test/sales.test.ts'), "jest.mock('src/sale/createSale');\nconst untouched = 'src/sale/salesReport';");
  assert.deepEqual(JSON.parse(read(root, 'stowline-baseline.json')), ['file-name src/sale/createSale.ts', 'file-name src/sale/other.ts', 'mixed-types src/sale/createSale.ts']);
});

test('dry run changes nothing; multi-export, misspelled and colliding files are skipped with a reason', () => {
  const root = makeGitRepo({
    'src/a/helpers.ts': 'export function one() {}\nexport function two() {}',
    'src/a/bad.ts': 'export function getComission() {}',
    'src/a/thing.ts': 'export function existing() {}',
    'src/a/existing.ts': 'export function existing() {}',
    'src/a/oldName.ts': 'export function renamed() {}',
  });
  const files = ['src/a/helpers.ts', 'src/a/bad.ts', 'src/a/thing.ts', 'src/a/existing.ts', 'src/a/oldName.ts'];
  const result = fixFileNames({ root, config, files, isDryRun: true });

  assert.match(result.output, /would rename 1 files\n {2}src\/a\/oldName\.ts → src\/a\/renamed\.ts/);
  assert.match(result.output, /helpers\.ts: exports 2 values \(one, two\); split it/);
  assert.match(result.output, /bad\.ts: its export getComission is misspelled/);
  assert.match(result.output, /thing\.ts: src\/a\/existing\.ts already exists/);
  assert.ok(fs.existsSync(path.join(root, 'src/a/oldName.ts')));
});

test('a case-only rename works on case-insensitive file systems', () => {
  const root = makeGitRepo({ 'src/a/createsale.ts': 'export function createSale() {}', 'src/b.ts': "import { createSale } from 'src/a/createsale';\nexport const b = createSale;" });
  fixFileNames({ root, config, files: ['src/a/createsale.ts'], isDryRun: false });
  assert.deepEqual(fs.readdirSync(path.join(root, 'src/a')), ['createSale.ts']);
  assert.match(read(root, 'src/b.ts'), /src\/a\/createSale'/);
});

test('never renames a file a config names by path, a type-subject file or a typo-distance name', () => {
  const root = makeGitRepo({
    'src/queueConsumer.ts': 'export async function run() {}',
    'serverless.yml': 'functions:\n  queue:\n    handler: src/queueConsumer.run\n',
    'src/types/SaleVm.ts': 'export type SaleVm = { id: string };\nexport function createSaleVm() {}',
    'src/api/apiStoreCashRegister.ts': 'export function apiStoreCahRegister() {}',
  });
  const result = fixFileNames({ root, config, files: ['src/queueConsumer.ts', 'src/types/SaleVm.ts', 'src/api/apiStoreCashRegister.ts'], isDryRun: true });
  assert.match(result.output, /would rename 0 files/);
  assert.match(result.output, /queueConsumer\.ts: named by path in serverless\.yml/);
  assert.match(result.output, /SaleVm\.ts: its subject is the type SaleVm; move createSaleVm to its own file/);
  assert.match(result.output, /apiStoreCashRegister\.ts: apiStoreCahRegister is a typo away/);
});

test('renames a misspelled file name after its corrected export', () => {
  const root = makeGitRepo({ 'src/getComissionApi.ts': 'export function getCommissionApi() {}' });
  assert.match(fixFileNames({ root, config, files: ['src/getComissionApi.ts'], isDryRun: true }).output, /src\/getComissionApi\.ts → src\/getCommissionApi\.ts/);
});

test('names a constants file after its type and counts overloads once', () => {
  const root = makeGitRepo({
    'src/constants/ComissionType.ts': "export const CommissionTypes = { QTY: 'QTY' } as const;\nexport type CommissionType = (typeof CommissionTypes)[keyof typeof CommissionTypes];",
    'src/db/mapDocToComission.ts':
      'export function mapDocToCommission(doc: A): B;\nexport function mapDocToCommission(doc: undefined): undefined;\nexport function mapDocToCommission(doc: unknown) { return doc; }',
  });
  const result = fixFileNames({ root, config, files: ['src/constants/ComissionType.ts', 'src/db/mapDocToComission.ts'], isDryRun: true });
  assert.match(result.output, /src\/constants\/ComissionType\.ts → src\/constants\/CommissionType\.ts/);
  assert.match(result.output, /src\/db\/mapDocToComission\.ts → src\/db\/mapDocToCommission\.ts/);
});

test('names a file after the {name} of a configured export pattern', () => {
  const root = makeGitRepo({ 'src/stores/comissionStore.ts': "export const useCommissionStore = defineStore('comission', () => ({}));" });
  const storeConfig = validateConfig({ include: ['src/'], exportNames: [{ path: 'src/stores/', pattern: 'use{Name}' }] });
  assert.match(fixFileNames({ root, config: storeConfig, files: ['src/stores/comissionStore.ts'], isDryRun: true }).output, /comissionStore\.ts → src\/stores\/commissionStore\.ts/);
});

test('rewrites aliased importers and keeps the alias', () => {
  const root = makeGitRepo({
    'src/components/utils/cards.ts': 'export function buildCard() {}',
    'src/components/Card.vue': "<script setup lang=\"ts\">\nimport { buildCard } from 'components/utils/cards';\nimport { x } from '@/components/utils/cards';\n</script>",
  });
  const aliasConfig = validateConfig({ include: ['src/'], aliases: { 'components/': 'src/components/', '@/': 'src/' } });
  fixFileNames({ root, config: aliasConfig, files: ['src/components/utils/cards.ts'], isDryRun: false });
  assert.equal(
    read(root, 'src/components/Card.vue'),
    "<script setup lang=\"ts\">\nimport { buildCard } from 'components/utils/buildCard';\nimport { x } from '@/components/utils/buildCard';\n</script>"
  );
});

test('flags misplaced files by name and moves them from moveFrom, keeping their subfolder', () => {
  const root = makeGitRepo({
    'src/types/admin/UserVm.ts': 'export type UserVm = { id: string };',
    'src/pages/User.vue': '<script setup lang="ts">\nimport type { UserVm } from \'src/types/admin/UserVm\';\n</script>',
    'src/utils/buildUserVm.ts': 'export function buildUserVm() {}',
  });
  const placementConfig = validateConfig({
    include: ['src/'],
    placements: [{ files: '^[A-Z]\\w*Vm$', path: 'src/Api/types/', moveFrom: 'src/types/', message: 'view models live with the API client' }],
  });
  const result = fixFileNames({ root, config: placementConfig, files: ['src/types/admin/UserVm.ts', 'src/utils/buildUserVm.ts'], isDryRun: false });
  assert.match(result.output, /src\/types\/admin\/UserVm\.ts → src\/Api\/types\/admin\/UserVm\.ts \(1 imports\)/);
  assert.match(read(root, 'src/pages/User.vue'), /from 'src\/Api\/types\/admin\/UserVm'/);
});

test('names a file after a constant-case export in the file own case style', () => {
  const root = makeGitRepo({ 'src/utils/version.ts': "export const APP_VERSION = '1';", 'src/config/Lifetime.ts': 'export const STRIPE_CHECKOUT_SESSION_LIFETIME_HOURS = 24;' });
  const output = fixFileNames({ root, config, files: ['src/utils/version.ts', 'src/config/Lifetime.ts'], isDryRun: true }).output;
  assert.match(output, /src\/utils\/version\.ts → src\/utils\/appVersion\.ts/);
  assert.match(output, /src\/config\/Lifetime\.ts → src\/config\/StripeCheckoutSessionLifetimeHours\.ts/);
});

test('rewrites the app-relative imports of a monorepo, only in the app that owns the file', () => {
  const root = makeGitRepo({
    'apps/server/package.json': '{}',
    'apps/web/package.json': '{}',
    'packages/shared/package.json': '{}',
    'apps/server/src/db/thing.ts': 'export function getThing() {}',
    'apps/server/src/api/useThing.ts': "import { getThing } from 'src/db/thing';\nexport const useThing = getThing;",
    'apps/server/test/thing.test.ts': "import { getThing } from 'src/db/thing';\nconst label = 'thing';",
    'apps/web/src/db/thing.ts': 'export function thing() {}',
    'apps/web/src/useWeb.ts': "import { thing } from 'src/db/thing';\nexport const useWeb = thing;",
    'packages/shared/src/money.ts': 'export function formatMoney() {}',
    'apps/web/src/pay.ts': "import { formatMoney } from '@x/shared/money';\nexport const pay = formatMoney;",
    'stowline-baseline.json': JSON.stringify(['layer-imports:src/jobs/ apps/server/src/db/thing.ts']),
  });
  const monorepoConfig = validateConfig({ aliases: { '@x/shared/': 'packages/shared/src/' } });
  const result = fixFileNames({ root, config: monorepoConfig, files: ['apps/server/src/db/thing.ts', 'apps/web/src/db/thing.ts', 'packages/shared/src/money.ts'], isDryRun: false });

  assert.match(result.output, /apps\/server\/src\/db\/thing\.ts → apps\/server\/src\/db\/getThing\.ts \(2 imports\)/);
  assert.match(read(root, 'apps/server/src/api/useThing.ts'), /from 'src\/db\/getThing'/);
  assert.equal(read(root, 'apps/server/test/thing.test.ts'), "import { getThing } from 'src/db/getThing';\nconst label = 'thing';");
  assert.match(read(root, 'apps/web/src/useWeb.ts'), /from 'src\/db\/thing'/);
  assert.match(read(root, 'apps/web/src/pay.ts'), /from '@x\/shared\/formatMoney'/);
  assert.deepEqual(JSON.parse(read(root, 'stowline-baseline.json')), ['layer-imports:src/jobs/ apps/server/src/db/getThing.ts']);
});

test("never renames a Lambda handler named by its app's own config file", () => {
  const root = makeGitRepo({
    'apps/server/src/queueConsumer.ts': 'export async function run() {}',
    'apps/server/serverless.yml': 'functions:\n  queue:\n    handler: src/queueConsumer.run\n',
  });
  const result = fixFileNames({ root, config: validateConfig({}), files: ['apps/server/src/queueConsumer.ts'], isDryRun: true });
  assert.match(result.output, /queueConsumer\.ts: named by path in apps\/server\/serverless\.yml/);
});

test('git records a case-only rename of a tracked file', () => {
  const root = makeGitRepo({ 'src/a/createsale.ts': 'export function createSale() {}' });
  const git = (...args: Array<string>) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('config', 'core.ignorecase', 'true');
  git('add', '-A');
  fixFileNames({ root, config, files: ['src/a/createsale.ts'], isDryRun: false });
  assert.equal(git('ls-files'), 'src/a/createSale.ts\n');
  assert.deepEqual(fs.readdirSync(path.join(root, 'src/a')), ['createSale.ts']);
});

test('never renames a file with platform variants', () => {
  const root = makeGitRepo({
    'src/install.web.ts': 'export function useInstall() {}',
    'src/install.ts': 'export function useInstall() {}',
  });
  const result = fixFileNames({ root, config, files: ['src/install.web.ts', 'src/install.ts'], isDryRun: true });
  assert.match(result.output, /would rename 0 files/);
  assert.match(result.output, /install\.web\.ts: has platform variants/);
  assert.match(result.output, /install\.ts: has platform variants/);
});
