// @ts-check
import path from 'node:path';

import { readModule } from './readModule.mjs';
import { unrelatedTypes } from './unrelatedTypes.mjs';

// Frequent misspellings, matched inside camelCase words.
const MISSPELLINGS = ['avaible', 'analitycts', 'previus', 'comission', 'colum[^n]', 'ocurr?ied', 'critital', 'recieve', 'adress', 'seperat', 'occured', 'lenght', 'widht'];

// A file may state why it must stay whole: `keelson:exempt <reason>` (`structure:exempt` is the older spelling).
const EXEMPT_MARKER = /(keelson|structure):exempt /;

/** @typedef {[import('./rules.mjs').RuleName, string]} Violation rule and detail */

/**
 * @param {string} file Repository-relative path.
 * @param {string} text File contents.
 * @param {import('./defaultConfig.mjs').KeelsonConfig} config
 * @returns {Array<Violation>}
 */
export function findViolations(file, text, config) {
  const base = path.basename(file).replace(/\.(ts|tsx)$/, '');
  const { exports, isBarrel, hasDefault, imports } = readModule(file, text);
  /** @type {Array<Violation>} */
  const violations = [];
  const misspelling = new RegExp([...MISSPELLINGS, ...config.misspellings].join('|'), 'i');

  for (const forbidden of findLayerViolations(file, imports, config.layers)) violations.push(['layer-imports', forbidden]);
  if (config.dbFolder && file.startsWith(config.dbFolder) && !file.includes('/mapper/') && /(?:Doc|ToDoc|FromDoc)$|^mapDocTo/.test(base)) violations.push(['db-mapper-folder', base]);
  const constObject = exports.find(({ isConstObject }) => isConstObject);
  if (constObject && !/(^|\/)constants\//.test(file)) violations.push(['constant-folder', constObject.name]);
  for (const { name } of exports) if (misspelling.test(name)) violations.push(['spelling', name]);

  // Entry files named by a host (Lambda `handler`), index/barrel files and default exports keep their shape.
  const isLambdaEntry = exports.some(({ name, isType }) => name === 'handler' && !isType);
  if (EXEMPT_MARKER.test(text) || isBarrel || hasDefault || isLambdaEntry || base === 'index' || exports.length === 0) return withoutDisabled(violations, config);

  const values = exports.filter(({ isType }) => !isType);
  const types = exports.filter(({ isType }) => isType);
  const inTypesFolder = /(^|\/)types\//.test(file);
  // A constants file is named after its type and holds the plural object (ActivationStatus.ts → ActivationStatuses).
  /** @param {string} name */
  const pluralOf = name => [`${name}s`, `${name}es`, `${name.replace(/y$/, '')}ies`];
  if (values.length > 0 && !values.some(({ name }) => name === base || pluralOf(base).includes(name))) violations.push(['file-name', values[0].name]);
  if (values.length === 0 && !inTypesFolder && !types.some(({ name }) => name === base)) violations.push(['type-file-name', types[0].name]);
  if (values.length > config.maxValueExports) violations.push(['value-exports', String(values.length)]);
  const stray = unrelatedTypes(base, types);
  if (stray.length > 0 && stray.length < types.length + (values.length > 0 ? 1 : 0)) {
    const strayNames = stray.map(({ name }) => name).join(',');
    if (values.length > 0) violations.push(['mixed-types', strayNames]);
    else if (!config.allowUnrelatedTypes.includes(file)) violations.push(['unrelated-types', strayNames]);
  }
  return withoutDisabled(violations, config);
}

/**
 * @param {string} file
 * @param {Array<string>} imports
 * @param {Array<import('./defaultConfig.mjs').LayerRule>} layers
 * @returns {Array<string>} The forbidden prefixes this file imports.
 */
function findLayerViolations(file, imports, layers) {
  const applicable = layers.filter(({ target }) => file.startsWith(target));
  if (applicable.length === 0) return [];
  const specifiers = imports.map(specifier => (specifier.startsWith('.') ? path.posix.join(path.posix.dirname(file), specifier) : specifier));
  return applicable.flatMap(({ forbid }) => forbid.filter(prefix => specifiers.some(specifier => specifier === prefix.replace(/\/$/, '') || specifier.startsWith(prefix))));
}

/**
 * @param {Array<Violation>} violations
 * @param {import('./defaultConfig.mjs').KeelsonConfig} config
 */
function withoutDisabled(violations, config) {
  return violations.filter(([rule]) => config.rules[rule] !== 'off');
}
