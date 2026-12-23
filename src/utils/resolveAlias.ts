/** The repository path a specifier points at through a path alias (`components/Card.vue` → `src/components/Card.vue`), or the specifier itself. */
export function resolveAlias(specifier: string, aliases: Record<string, string>): string {
  const alias = Object.keys(aliases)
    .filter(prefix => specifier.startsWith(prefix))
    .sort((first, second) => second.length - first.length)[0];
  return alias === undefined ? specifier : `${aliases[alias] ?? ''}${specifier.slice(alias.length)}`;
}
