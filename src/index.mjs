// @ts-check
export { defaultConfig } from './defaultConfig.mjs';
export { findViolations } from './findViolations.mjs';
export { RULES } from './rules.mjs';
export { runKeelson } from './runKeelson.mjs';

/**
 * Typed identity for `keelson.config.mjs`.
 * @param {Partial<import('./defaultConfig.mjs').KeelsonConfig>} config
 */
export const defineConfig = config => config;
