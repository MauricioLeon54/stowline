import assert from 'node:assert/strict';
import { test } from 'node:test';

import { validateConfig } from 'src/config/validateConfig';
import { findViolations } from 'src/rules/findViolations';
import { parseArguments } from 'src/run/parseArguments';

const config = validateConfig({
  layers: [{ target: 'src/components/', forbid: ['src/db/'] }],
  exportNames: [{ path: 'src/stores/', pattern: 'use{Name}' }],
  routes: { target: 'src/api/', calls: { apiMethod: 1, get: 0, post: 0 } },
});

test('accepts the configured export name pattern only in its folder', () => {
  const store = "export const useCartStore = defineStore('cart', () => ({}));";
  assert.deepEqual(findViolations('src/stores/cartStore.ts', store, config), []);
  assert.deepEqual(findViolations('src/utils/cartStore.ts', store, config), [['file-name', 'useCartStore']]);
});

test('checks the imports of Vue script blocks but not their shape', () => {
  const component = "<template><div /></template>\n<script setup lang=\"ts\">\nimport { findSale } from '../../db/findSale';\nimport { x } from 'src/db/x';\n</script>";
  assert.deepEqual(findViolations('src/components/SaleCard.vue', component, config), [
    ['relative-imports', '../../db/findSale'],
    ['layer-imports', 'src/db/'],
  ]);
  assert.deepEqual(findViolations('src/components/Plain.vue', '<template><div /></template>', config), []);
});

test('flags an exemption marker that no longer skips anything', () => {
  assert.deepEqual(findViolations('src/utils/createSale.ts', '// stowline:exempt legacy\nexport function createSale() {}', config), [['stale-exempt', 'no shape rule to skip']]);
  assert.deepEqual(findViolations('src/utils/sales.ts', '// stowline:exempt start and stop share state\nexport function start() {}\nexport function stop() {}', config), []);
});

test('requires kebab-case, correctly spelled route segments', () => {
  const routes = [
    'export function apiStoreSale(url: string, app: App) {',
    "  url = url + '/sale';",
    '  apiMethod(HttpMethods.post, `${url}/filter-sales`, handler, app);',
    '  apiMethod(HttpMethods.get, `${url}/get-sale/:saleId`, handler, app);',
    '  apiMethod(HttpMethods.get, `${url}/getStoreDashboard`, handler, app);',
    "  apiMethod(HttpMethods.post, url + '/filter-comissions', handler, app);",
    '}',
  ].join('\n');
  assert.deepEqual(findViolations('src/api/sale/apiStoreSale.ts', routes, config), [['route-path', 'getStoreDashboard,filter-comissions']]);
});

test('skips deprecated route aliases that say why', () => {
  const routes = [
    'export function apiStoreSale(url: string, app: App) {',
    '  apiMethod(HttpMethods.post, `${url}/filter-commissions`, handler, app);',
    '  /** @deprecated old misspelled path, kept for app versions before 3.7; remove after 2027-06 */',
    '  apiMethod(HttpMethods.post, `${url}/filter-comissions`, handler, app);',
    '  // @deprecated',
    '  apiMethod(HttpMethods.post, `${url}/filterSales`, handler, app);',
    '}',
  ].join('\n');
  assert.deepEqual(findViolations('src/api/sale/apiStoreSale.ts', routes, config), [['route-path', 'filterSales']]);
});

test('accepts hyphens next to interpolations and parameter segments', () => {
  const routes = 'export function apiX(url: string) {\n  apiMethod(HttpMethods.get, `${url}/get-${kind}/:storeId/*`, handler);\n}';
  assert.deepEqual(findViolations('src/api/x/apiX.ts', routes, config), []);
});

test('rejects bad config and arguments instead of ignoring them', () => {
  assert.throws(() => validateConfig({ exportNames: [{ path: 'src/', pattern: 'useStore' }] }), /\{name\}/);
  assert.throws(() => validateConfig({ extensions: ['vue'] }), /extensions/);
  assert.throws(() => validateConfig({ routes: { target: 'src/api/', calls: {} } }), /routes/);
  assert.throws(() => validateConfig({ routes: { target: 'src/api/', calls: ['apiMethod'] } }), /routes/);
  assert.throws(() => parseArguments(['--rule', 'nope']), /unknown rule/);
  assert.throws(() => parseArguments(['--path']), /needs a value/);
  assert.deepEqual(parseArguments(['--fix', '--dry-run', '--path', 'src/sale/']), { mode: 'fix', allowNew: false, isDryRun: true, showAll: false, pathPrefix: 'src/sale/', rule: undefined });
});

test('only a comment that starts with the marker exempts a file', () => {
  const mention = '/** Files may say `stowline:exempt <reason>`. */\nexport function one() {}\nexport function two() {}';
  assert.deepEqual(findViolations('src/utils/helpers.ts', mention, config), [['file-name', 'one']]);
  assert.deepEqual(findViolations('src/utils/helpers.ts', '/* stowline:exempt shared state */\nexport function one() {}\nexport function two() {}', config), []);
  assert.deepEqual(findViolations('src/utils/helpers.ts', '// stowline:exempt\nexport function one() {}\nexport function two() {}', config), [['file-name', 'one']]);
});

test('reads the path argument position of each route function and ignores non-path literals', () => {
  const routes = "export function apiHooks(app: App) {\n  app.post('/webhooks/appStore', handler);\n  app.get('/webhooks/rappi/:event', handler);\n  cache.get('someKey', fallback);\n}";
  assert.deepEqual(findViolations('src/api/apiHooks.ts', routes, config), [['route-path', 'appStore']]);
});

test('accepts the constant-case form of the file name and its plural', () => {
  assert.deepEqual(findViolations('src/config/appVersion.ts', "export const APP_VERSION = '1.0.0';", config), []);
  assert.deepEqual(
    findViolations('src/constants/WalletCardStoreField.ts', "export const WALLET_CARD_STORE_FIELDS = ['a'] as Array<WalletCardStoreField>;\nexport type WalletCardStoreField = 'a';", config),
    []
  );
  assert.deepEqual(findViolations('src/config/appVersion.ts', "export const APP_VERSIONS_OLD = '1.0.0';", config), [['file-name', 'APP_VERSIONS_OLD']]);
});

test('resolves aliases before checking layers', () => {
  const aliasConfig = validateConfig({ aliases: { 'components/': 'src/components/' }, layers: [{ target: 'src/utils/', forbid: ['src/components/'] }] });
  assert.deepEqual(findViolations('src/utils/formatCard.ts', "import { Card } from 'components/Card';\nexport function formatCard() {}", aliasConfig), [['layer-imports', 'src/components/']]);
  assert.throws(() => validateConfig({ aliases: { components: 'src/components/' } }), /aliases/);
});

test('a placement rule flags a matching file outside its folder only', () => {
  const placementConfig = validateConfig({ placements: [{ files: '^[A-Z]\\w*Vm$', path: 'src/Api/types/' }] });
  assert.deepEqual(findViolations('src/types/UserVm.ts', 'export type UserVm = { id: string };', placementConfig), [['placement', 'src/Api/types/']]);
  assert.deepEqual(findViolations('src/Api/types/UserVm.ts', 'export type UserVm = { id: string };', placementConfig), []);
  assert.deepEqual(findViolations('src/utils/buildUserVm.ts', 'export function buildUserVm() {}', placementConfig), []);
  assert.throws(() => validateConfig({ placements: [{ files: 'Vm$', path: 'src/Api/types' }] }), /placements/);
});

test('a route word pattern accepts field-name words and still rejects camelCase actions', () => {
  const fieldConfig = validateConfig({ routes: { target: 'src/api/', calls: { apiMethod: 1 }, wordPattern: '^([a-z0-9]+|[a-z][A-Za-z0-9]*Ids?)$' } });
  const routes =
    'export function apiX(url: string) {\n  apiMethod(HttpMethods.post, `${url}/get-products-by-productIds`, handler);\n  apiMethod(HttpMethods.get, `${url}/get-invoice-by-saleId/:saleId`, handler);\n  apiMethod(HttpMethods.get, `${url}/getStoreAppContext`, handler);\n}';
  assert.deepEqual(findViolations('src/api/x/apiX.ts', routes, fieldConfig), [['route-path', 'getStoreAppContext']]);
  assert.deepEqual(findViolations('src/api/x/apiX.ts', routes, config), [['route-path', 'get-products-by-productIds,get-invoice-by-saleId,getStoreAppContext']]);
});

test('constant families: related values pass, strangers and functions do not', () => {
  const familyConfig = validateConfig({ constantFamilies: ['src/constants/'] });
  const limits = 'export const SUPPORT_MEETING_DURATION_MINUTES = 30;\nexport const MAX_SUPPORT_MEETING_PROPOSED_TIMES = 3;';
  assert.deepEqual(findViolations('src/constants/SupportMeetingLimits.ts', limits, familyConfig), []);
  assert.deepEqual(findViolations('src/constants/Day.ts', "export const Days = { MONDAY: 'MONDAY' } as const;\nexport type Day = keyof typeof Days;", familyConfig), []);
  assert.deepEqual(findViolations('src/constants/SystemRole.ts', "export const SystemRoles = { A: 'A' } as const;\nexport const SELLER_ROLES = ['A'];", familyConfig), []);
  assert.deepEqual(findViolations('src/constants/DistanceUnit.ts', "export const KM = 'km';\nexport type DistanceUnit = typeof KM;", familyConfig), [['constant-family', 'KM']]);
  const withFunction = "export const TicketTemplateFieldKeys = { A: 'A' } as const;\nexport function isHidingForbidden() { return true; }\nexport const getAllowedAligns = () => [];";
  assert.deepEqual(findViolations('src/constants/TicketTemplateField.ts', withFunction, familyConfig), [['constant-function', 'isHidingForbidden,getAllowedAligns']]);
  assert.deepEqual(findViolations('src/utils/limits.ts', limits, familyConfig), [['file-name', 'SUPPORT_MEETING_DURATION_MINUTES']]);
  assert.deepEqual(findViolations('src/translates/constants/translateSaleStatus.ts', 'export function translateSaleStatus() {}', familyConfig), []);
  assert.throws(() => validateConfig({ constantFamilies: true }), /constantFamilies/);
});

test('names a platform variant without its suffix', () => {
  for (const platform of ['web', 'native', 'ios', 'android']) assert.deepEqual(findViolations(`src/useInstall.${platform}.ts`, 'export function useInstall() {}', config), []);
  assert.deepEqual(findViolations('src/install.web.ts', 'export function useInstall() {}', config), [['file-name', 'useInstall']]);
});
