// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { defaultConfig } from './defaultConfig.mjs';
import { RULES } from './rules.mjs';

const CONFIG_FILE = 'keelson.config.mjs';

/**
 * Reads `keelson.config.mjs` from the repository root and fills in the defaults.
 * Unknown keys and rule names fail, so a typo never silently disables a check.
 * @param {string} root
 * @returns {Promise<import('./defaultConfig.mjs').KeelsonConfig>}
 */
export async function loadConfig(root) {
  const configPath = path.join(root, CONFIG_FILE);
  if (!fs.existsSync(configPath)) throw new Error(`keelson: ${CONFIG_FILE} not found in ${root}`);
  const loaded = (await import(pathToFileURL(configPath).href)).default;
  if (typeof loaded !== 'object' || loaded === null) throw new Error(`keelson: ${CONFIG_FILE} must export a default object`);
  return validateConfig(loaded);
}

/**
 * @param {Record<string, unknown>} loaded
 * @returns {import('./defaultConfig.mjs').KeelsonConfig}
 */
export function validateConfig(loaded) {
  const unknownKeys = Object.keys(loaded).filter(key => !(key in defaultConfig));
  if (unknownKeys.length > 0) throw new Error(`keelson: unknown config keys: ${unknownKeys.join(', ')}`);
  const config = { ...defaultConfig, ...loaded };
  const unknownRules = Object.keys(config.rules).filter(rule => !(rule in RULES));
  if (unknownRules.length > 0) throw new Error(`keelson: unknown rules: ${unknownRules.join(', ')}`);
  if (!Number.isInteger(config.maxValueExports) || config.maxValueExports < 1) throw new Error('keelson: maxValueExports must be a positive integer');
  for (const layer of config.layers)
    if (typeof layer.target !== 'string' || !Array.isArray(layer.forbid) || layer.forbid.length === 0) throw new Error('keelson: each layer needs a target and a non-empty forbid list');
  return config;
}
