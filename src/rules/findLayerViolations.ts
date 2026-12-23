import path from 'node:path';

import type { LayerRule } from 'src/types/LayerRule';
import { resolveAlias } from 'src/utils/resolveAlias';

/** The forbidden prefixes this file imports; relative and aliased imports are resolved to repository paths first. */
export function findLayerViolations(file: string, imports: Array<string>, layers: Array<LayerRule>, aliases: Record<string, string> = {}): Array<string> {
  const applicable = layers.filter(({ target }) => file.startsWith(target));
  if (applicable.length === 0) return [];
  const specifiers = imports.map(specifier => (specifier.startsWith('.') ? path.posix.join(path.posix.dirname(file), specifier) : resolveAlias(specifier, aliases)));
  return applicable.flatMap(({ forbid }) => forbid.filter(prefix => specifiers.some(specifier => specifier === prefix.replace(/\/$/, '') || specifier.startsWith(prefix))));
}
