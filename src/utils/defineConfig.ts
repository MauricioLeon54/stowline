import type { StowlineConfig } from 'src/types/StowlineConfig';

/** Typed identity for `stowline.config.mjs`. */
export function defineConfig(config: Partial<StowlineConfig>): Partial<StowlineConfig> {
  return config;
}
