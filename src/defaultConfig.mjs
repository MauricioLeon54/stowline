// @ts-check

/**
 * @typedef {object} LayerRule
 * @property {string} target Repository path prefix of the files the rule applies to, such as `src/api/`.
 * @property {Array<string>} forbid Import specifier prefixes those files must not import, such as `src/db/`. Relative imports are resolved to repository paths first.
 * @property {string} [message] Why the boundary exists, printed with the violation.
 */

/**
 * @typedef {object} KeelsonConfig
 * @property {Array<string>} include Repository path prefixes to check; `''` checks every tracked file.
 * @property {Array<string>} exclude Extra regular expressions (as strings) of paths to skip.
 * @property {string} baseline Path of the baseline file, relative to the repository root.
 * @property {number} maxValueExports Most exported functions/constants allowed in one file.
 * @property {string | undefined} dbFolder Repository path prefix of the persistence layer (`src/db/`); enables `db-mapper-folder`.
 * @property {Array<LayerRule>} layers Import boundaries checked by `layer-imports`.
 * @property {Array<string>} allowUnrelatedTypes Files allowed to group unrelated types (an ID registry, for example).
 * @property {Array<string>} misspellings Extra misspellings (regular expressions) rejected in exported names.
 * @property {Partial<Record<import('./rules.mjs').RuleName, 'off'>>} rules Rules turned off for this repository.
 * @property {string} docs Where the rules are explained, printed when a check fails.
 */

/** @type {KeelsonConfig} */
export const defaultConfig = {
  include: [''],
  exclude: [],
  baseline: 'keelson-baseline.json',
  maxValueExports: 5,
  dbFolder: undefined,
  layers: [],
  allowUnrelatedTypes: [],
  misspellings: [],
  rules: {},
  docs: 'the keelson README',
};
