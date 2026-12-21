import { defaultConfig } from 'src/constants/defaultConfig';
import { RULES } from 'src/constants/RULES';
import type { KeelsonConfig } from 'src/types/KeelsonConfig';

/** Fills in the defaults. Unknown keys and rule names fail, so a typo never silently disables a check. */
export function validateConfig(loaded: Record<string, unknown>): KeelsonConfig {
  const unknownKeys = Object.keys(loaded).filter(key => !(key in defaultConfig));
  if (unknownKeys.length > 0) throw new Error(`keelson: unknown config keys: ${unknownKeys.join(', ')}`);
  const config: KeelsonConfig = { ...defaultConfig, ...loaded };
  const unknownRules = Object.keys(config.rules).filter(rule => !(rule in RULES));
  if (unknownRules.length > 0) throw new Error(`keelson: unknown rules: ${unknownRules.join(', ')}`);
  if (!Number.isInteger(config.maxValueExports) || config.maxValueExports < 1) throw new Error('keelson: maxValueExports must be a positive integer');
  for (const layer of config.layers)
    if (typeof layer.target !== 'string' || !Array.isArray(layer.forbid) || layer.forbid.length === 0) throw new Error('keelson: each layer needs a target and a non-empty forbid list');
  return config;
}
