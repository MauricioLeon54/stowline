import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { validateConfig } from 'src/config/validateConfig';
import type { KeelsonConfig } from 'src/types/KeelsonConfig';

const CONFIG_FILE = 'keelson.config.mjs';

/** Reads `keelson.config.mjs` from the repository root and fills in the defaults. */
export async function loadConfig(root: string): Promise<KeelsonConfig> {
  const configPath = path.join(root, CONFIG_FILE);
  if (!fs.existsSync(configPath)) throw new Error(`keelson: ${CONFIG_FILE} not found in ${root}`);
  const loaded: unknown = ((await import(pathToFileURL(configPath).href)) as { default?: unknown }).default;
  if (typeof loaded !== 'object' || loaded === null) throw new Error(`keelson: ${CONFIG_FILE} must export a default object`);
  return validateConfig(loaded as Record<string, unknown>);
}
