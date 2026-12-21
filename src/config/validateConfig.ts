import { defaultConfig } from 'src/constants/defaultConfig';
import { RULES } from 'src/constants/RULES';
import type { StowlineConfig } from 'src/types/StowlineConfig';

/** Fills in the defaults. Unknown keys and rule names fail, so a typo never silently disables a check. */
export function validateConfig(loaded: Record<string, unknown>): StowlineConfig {
  const unknownKeys = Object.keys(loaded).filter(key => !(key in defaultConfig));
  if (unknownKeys.length > 0) throw new Error(`stowline: unknown config keys: ${unknownKeys.join(', ')}`);
  const config: StowlineConfig = { ...defaultConfig, ...loaded };
  const unknownRules = Object.keys(config.rules).filter(rule => !(rule in RULES));
  if (unknownRules.length > 0) throw new Error(`stowline: unknown rules: ${unknownRules.join(', ')}`);
  if (!Number.isInteger(config.maxValueExports) || config.maxValueExports < 1) throw new Error('stowline: maxValueExports must be a positive integer');
  for (const layer of config.layers)
    if (typeof layer.target !== 'string' || !Array.isArray(layer.forbid) || layer.forbid.length === 0) throw new Error('stowline: each layer needs a target and a non-empty forbid list');
  return config;
}
