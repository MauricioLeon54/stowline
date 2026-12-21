import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { validateConfig } from 'src/config/validateConfig';
import type { StowlineConfig } from 'src/types/StowlineConfig';

const CONFIG_FILE = 'stowline.config.mjs';

/** Reads `stowline.config.mjs` from the repository root and fills in the defaults. */
export async function loadConfig(root: string): Promise<StowlineConfig> {
  const configPath = path.join(root, CONFIG_FILE);
  if (!fs.existsSync(configPath)) throw new Error(`stowline: ${CONFIG_FILE} not found in ${root}`);
  const loaded: unknown = ((await import(pathToFileURL(configPath).href)) as { default?: unknown }).default;
  if (typeof loaded !== 'object' || loaded === null) throw new Error(`stowline: ${CONFIG_FILE} must export a default object`);
  return validateConfig(loaded as Record<string, unknown>);
}
