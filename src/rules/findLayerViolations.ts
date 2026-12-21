import path from 'node:path';

import type { LayerRule } from 'src/types/LayerRule';

/** The forbidden prefixes this file imports; relative imports are resolved to repository paths first. */
export function findLayerViolations(file: string, imports: Array<string>, layers: Array<LayerRule>): Array<string> {
  const applicable = layers.filter(({ target }) => file.startsWith(target));
  if (applicable.length === 0) return [];
  const specifiers = imports.map(specifier => (specifier.startsWith('.') ? path.posix.join(path.posix.dirname(file), specifier) : specifier));
  return applicable.flatMap(({ forbid }) => forbid.filter(prefix => specifiers.some(specifier => specifier === prefix.replace(/\/$/, '') || specifier.startsWith(prefix))));
}
