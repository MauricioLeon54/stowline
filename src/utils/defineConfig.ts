import type { KeelsonConfig } from 'src/types/KeelsonConfig';

/** Typed identity for `keelson.config.mjs`. */
export function defineConfig(config: Partial<KeelsonConfig>): Partial<KeelsonConfig> {
  return config;
}
