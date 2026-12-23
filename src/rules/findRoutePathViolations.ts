import type { RoutePath } from 'src/types/RoutePath';

const DEFAULT_WORD_PATTERN = '^[a-z0-9]+$';

/** Route path segments with a word outside the word pattern (lowercase kebab-case by default) or a misspelling; deprecated aliases and `:params` are skipped. */
export function findRoutePathViolations(paths: Array<RoutePath>, misspelling: RegExp, wordPattern: string = DEFAULT_WORD_PATTERN): Array<string> {
  const word = new RegExp(wordPattern);
  const bad = new Set<string>();
  for (const { parts, isDeprecated } of paths) {
    if (isDeprecated) continue;
    for (const part of parts)
      for (const rawSegment of part.split('/')) {
        // A piece next to an interpolation may start or end with the hyphen that joins them: `get-${kind}`.
        const segment = rawSegment.replace(/^-|-$/g, '');
        if (!segment || /^[:*{]/.test(segment)) continue;
        const words = segment.replace(/^\./, '').split(/[.-]/);
        if (words.some(part => !word.test(part)) || misspelling.test(segment.replace(/-/g, ''))) bad.add(segment);
      }
  }
  return [...bad];
}
