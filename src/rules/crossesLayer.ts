/**
 * Whether an import, resolved to a repository path, is under a forbidden prefix. `isStrict` also reads the prefix from
 * the target's own app, so `src/db/` forbidden to `apps/server/src/api/` covers `apps/server/src/db/`.
 */
export function crossesLayer(specifier: string, prefix: string, target: string, isStrict: boolean): boolean {
  const sourceFolder = target.indexOf(`/${prefix.split('/')[0] ?? ''}/`);
  const prefixes = isStrict && sourceFolder > 0 ? [prefix, `${target.slice(0, sourceFolder + 1)}${prefix}`] : [prefix];
  return prefixes.some(candidate => specifier === candidate.replace(/\/$/, '') || specifier.startsWith(candidate));
}
