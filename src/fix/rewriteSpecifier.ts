import path from 'node:path';

import type { FileRename } from 'src/types/FileRename';
import { resolveAlias } from 'src/utils/resolveAlias';

/**
 * The specifier pointing at a renamed file's new path and that rename, or `undefined` when it points elsewhere.
 * Handles specifiers equal to the repository path (`src/sale/sales`), configured aliases (`components/Card`, kept as
 * an alias), paths from the importer's own package (`src/db/x` in apps/server; `packageRoots` end in /), relative ones,
 * and a trailing `.js`.
 */
export function rewriteSpecifier(
  specifier: string,
  importer: string,
  renamesByTarget: Map<string, FileRename>,
  aliases: Record<string, string> = {},
  packageRoots: Array<string> = []
): { specifier: string; rename: FileRename } | undefined {
  const jsSuffix = specifier.endsWith('.js') ? '.js' : '';
  const bare = jsSuffix ? specifier.slice(0, -jsSuffix.length) : specifier;
  const isRelative = bare.startsWith('./') || bare.startsWith('../');
  const packageRoot =
    !isRelative && bare.includes('/')
      ? packageRoots.filter(folder => importer.startsWith(folder) && renamesByTarget.has(`${folder}${bare}`)).sort((first, second) => second.length - first.length)[0]
      : undefined;
  if (packageRoot !== undefined) {
    const rename = renamesByTarget.get(`${packageRoot}${bare}`);
    const target = rename?.to.replace(/\.(ts|tsx)$/, '');
    if (rename && target?.startsWith(packageRoot)) return { specifier: `${target.slice(packageRoot.length)}${jsSuffix}`, rename };
  }
  const rename = renamesByTarget.get(isRelative ? path.posix.normalize(path.posix.join(path.posix.dirname(importer), bare)) : resolveAlias(bare, aliases));
  if (!rename) return undefined;

  const newTarget = rename.to.replace(/\.(ts|tsx)$/, '');
  if (!isRelative) {
    const alias = Object.keys(aliases).find(prefix => bare.startsWith(prefix) && newTarget.startsWith(aliases[prefix] ?? ''));
    const aliased = alias === undefined ? newTarget : `${alias}${newTarget.slice((aliases[alias] ?? '').length)}`;
    return { specifier: `${aliased}${jsSuffix}`, rename };
  }
  const relative = path.posix.relative(path.posix.dirname(importer), newTarget);
  return { specifier: `${relative.startsWith('.') ? relative : `./${relative}`}${jsSuffix}`, rename };
}
