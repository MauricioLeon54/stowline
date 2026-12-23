import assert from 'node:assert/strict';
import { test } from 'node:test';

import { validateConfig } from 'src/config/validateConfig';
import { defaultConfig } from 'src/constants/defaultConfig';
import { findViolations } from 'src/rules/findViolations';
import type { StowlineConfig } from 'src/types/StowlineConfig';

const config = validateConfig({
  dbFolder: 'src/db/',
  layers: [
    { target: 'src/api/', forbid: ['src/db/'], message: 'api goes through business' },
    { target: 'src/db/', forbid: ['src/api/', 'src/business/'] },
  ],
});
const check = (file: string, text: string, options: StowlineConfig = config) => findViolations(file, text, options);

test('accepts a file exporting a function named like the file', () => {
  assert.deepEqual(check('src/business/sale/createSale.ts', 'export async function createSale() {}'), []);
});

test('rejects a file whose exported function is named differently', () => {
  assert.deepEqual(check('src/business/sale/sales.ts', 'export function createSale() {}'), [['file-name', 'createSale']]);
});

test('accepts a constants file holding the plural object of its type', () => {
  const text = "export const ActivationStatuses = { ACTIVE: 'ACTIVE' } as const;\nexport type ActivationStatus = (typeof ActivationStatuses)[keyof typeof ActivationStatuses];";
  assert.deepEqual(check('src/constants/ActivationStatus.ts', text), []);
  assert.deepEqual(check('src/constants/Category.ts', "export const Categories = { A: 'A' } as const;"), []);
});

test('rejects an `as const` object outside a constants folder', () => {
  assert.deepEqual(check('src/utils/Colors.ts', "export const Colors = { RED: 'red' } as const;"), [['constant-folder', 'Colors']]);
});

test('requires a types-only file outside types/ to export a type named like the file', () => {
  assert.deepEqual(check('src/business/sale/Sale.ts', 'export type Sale = { id: string };'), []);
  assert.deepEqual(check('src/business/sale/models.ts', 'export type Sale = { id: string };'), [['type-file-name', 'Sale']]);
  assert.deepEqual(check('src/business/sale/types/models.ts', 'export type Sale = { id: string };'), []);
});

test('limits exported values per file', () => {
  const text = ['a', 'b', 'c', 'd', 'e', 'f'].map(name => `export const ${name} = 1;`).join('\n') + '\nexport const helpers = 1;';
  assert.deepEqual(check('src/utils/helpers.ts', text), [['value-exports', '7']]);
  assert.deepEqual(check('src/utils/helpers.ts', text, { ...config, maxValueExports: 10 }), []);
});

test('flags types unrelated to a code file but keeps related ones', () => {
  const text = 'export type CreateSaleRequest = { total: string };\nexport type Invoice = { id: string };\nexport function createSale(request: CreateSaleRequest) {}';
  assert.deepEqual(check('src/business/sale/createSale.ts', text), [['mixed-types', 'Invoice']]);
  const related = 'export type SaleLine = { total: string };\nexport type LineTax = { rate: string };\nexport type Sale = { lines: Array<SaleLine>; taxes: Array<LineTax> };';
  assert.deepEqual(check('src/types/Sale.ts', related), []);
});

test('relates a type to its file through singular and plural forms and acronyms', () => {
  const expenses = 'export const expenseApis = {};\nexport type FilterExpensesApiResponse = { total: number };';
  assert.deepEqual(check('src/Api/routes/store/expenseApis.ts', expenses), []);
  const kds = 'export const kdsRoutes = [];\nexport type KDSRoutesNamedMap = { home: string };';
  assert.deepEqual(check('src/router/routes/store/kdsRoutes.ts', kds), []);
});

test('lets a type home hold the request and response types of its actions', () => {
  const text = 'export const transactionApis = {};\nexport type GetWalletApiResponse = { balance: string };';
  assert.deepEqual(check('src/Api/routes/transactionApis.ts', text), [['mixed-types', 'GetWalletApiResponse']]);
  assert.deepEqual(check('src/Api/routes/transactionApis.ts', text, { ...config, typeHomes: ['src/Api/routes/'] }), []);
});

test('flags a types file grouping different subjects unless allowed', () => {
  const text = 'export type Sale = { id: string };\nexport type Driver = { id: string };';
  assert.deepEqual(check('src/types/Sale.ts', text), [['unrelated-types', 'Driver']]);
  assert.deepEqual(check('src/types/Sale.ts', text, { ...config, allowUnrelatedTypes: ['src/types/Sale.ts'] }), []);
});

test('rejects known misspellings, built-in and configured', () => {
  assert.deepEqual(check('src/utils/getAvaibleSeats.ts', 'export function getAvaibleSeats() {}'), [['spelling', 'getAvaibleSeats']]);
  assert.deepEqual(check('src/utils/getColumns.ts', 'export function getColumns() {}'), []);
  assert.deepEqual(check('src/utils/getTabel.ts', 'export function getTabel() {}', { ...config, misspellings: ['tabel'] }), [['spelling', 'getTabel']]);
});

test('requires db Doc types and mappers to live in mapper/', () => {
  assert.deepEqual(check('src/db/sale/SaleDoc.ts', 'export type SaleDoc = { _id: string };'), [['db-mapper-folder', 'SaleDoc']]);
  assert.deepEqual(check('src/db/sale/mapper/SaleDoc.ts', 'export type SaleDoc = { _id: string };'), []);
  assert.deepEqual(check('src/db/sale/mapDocToSale.ts', 'export function mapDocToSale() {}', { ...config, dbFolder: undefined }), []);
});

test('rejects forbidden layer imports, aliased, relative and dynamic', () => {
  assert.deepEqual(check('src/api/sale/getSaleApi.ts', "import { getSaleInDb } from 'src/db/sale/getSaleInDb';\nexport function getSaleApi() {}"), [['layer-imports', 'src/db/']]);
  assert.deepEqual(check('src/api/sale/getSaleApi.ts', "import { x } from '../../db/sale/x';\nexport function getSaleApi() {}"), [
    ['relative-imports', '../../db/sale/x'],
    ['layer-imports', 'src/db/'],
  ]);
  assert.deepEqual(check('src/db/sale/getSaleInDb.ts', "export async function getSaleInDb() { await import('src/business/sale/x'); }"), [['layer-imports', 'src/business/']]);
  assert.deepEqual(check('src/api/sale/getSaleApi.ts', "import { getSale } from 'src/business/sale/getSale';\nimport { dbx } from 'src/dbHelpers/x';\nexport function getSaleApi() {}"), []);
});

test('keeps the shape of exempt, barrel, default-export, index and Lambda entry files', () => {
  assert.deepEqual(check('src/api.ts', '// stowline:exempt the app entry\nexport function a() {}\nexport function b() {}'), []);
  assert.deepEqual(check('src/server.ts', '// structure:exempt older marker\nexport function a() {}'), []);
  assert.deepEqual(check('src/utils/all.ts', "export * from 'src/utils/a';"), []);
  assert.deepEqual(check('src/pages/Home.tsx', 'export default function Page() { return null; }'), []);
  assert.deepEqual(check('src/mailQueueConsumer.ts', 'export const handler = async () => {};'), []);
});

test('an exempt file still gets layer, spelling and folder checks', () => {
  assert.deepEqual(check('src/api/x.ts', "// stowline:exempt entry\nimport { a } from 'src/db/a';\nexport function a() {}"), [['layer-imports', 'src/db/']]);
});

test('turning a rule off drops it', () => {
  assert.deepEqual(check('src/business/sale/sales.ts', 'export function createSale() {}', { ...config, rules: { 'file-name': 'off' } }), []);
});

test('config validation rejects unknown keys and rules', () => {
  assert.throws(() => validateConfig({ maxExports: 5 }), /unknown config keys: maxExports/);
  assert.throws(() => validateConfig({ rules: { 'file-names': 'off' } }), /unknown rules: file-names/);
  assert.throws(() => validateConfig({ layers: [{ target: 'src/api/', forbid: [] }] }), /non-empty forbid/);
  assert.deepEqual(validateConfig({}), defaultConfig);
});

test('rejects relative imports, static, re-exported and dynamic', () => {
  assert.deepEqual(check('src/business/sale/createSale.ts', "import { x } from './x';\nexport function createSale() {}"), [['relative-imports', './x']]);
  assert.deepEqual(check('src/utils/all.ts', "export * from '../utils/a';"), [['relative-imports', '../utils/a']]);
  assert.deepEqual(check('src/business/sale/createSale.ts', "export async function createSale() { await import('./lazy'); }"), [['relative-imports', './lazy']]);
  assert.deepEqual(check('src/business/sale/createSale.ts', "import { x } from 'src/utils/x';\nimport fs from 'node:fs';\nexport function createSale() {}"), []);
});
