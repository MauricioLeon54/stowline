import type { RoutePath } from 'src/types/RoutePath';

const KEBAB_SEGMENT = /^\.?[a-z0-9]+([.-][a-z0-9]+)*$/;

/** Route path segments that are not kebab-case or contain a misspelling; deprecated aliases and `:params` are skipped. */
export function findRoutePathViolations(paths: Array<RoutePath>, misspelling: RegExp): Array<string> {
  const bad = new Set<string>();
  for (const { parts, isDeprecated } of paths) {
    if (isDeprecated) continue;
    for (const part of parts)
      for (const rawSegment of part.split('/')) {
        // A piece next to an interpolation may start or end with the hyphen that joins them: `get-${kind}`.
        const segment = rawSegment.replace(/^-|-$/g, '');
        if (!segment || /^[:*{]/.test(segment)) continue;
        if (!KEBAB_SEGMENT.test(segment) || misspelling.test(segment.replace(/-/g, ''))) bad.add(segment);
      }
  }
  return [...bad];
}
