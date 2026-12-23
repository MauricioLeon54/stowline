import path from 'node:path';

import type { FileRename } from 'src/types/FileRename';

/**
 * The specifier pointing at a renamed file's new path and that rename, or `undefined` when it points elsewhere.
 * Handles path-alias specifiers equal to the repository path (`src/sale/sales`), relative ones, and a trailing `.js`.
 */
export function rewriteSpecifier(specifier: string, importer: string, renamesByTarget: Map<string, FileRename>): { specifier: string; rename: FileRename } | undefined {
  const jsSuffix = specifier.endsWith('.js') ? '.js' : '';
  const bare = jsSuffix ? specifier.slice(0, -jsSuffix.length) : specifier;
  const isRelative = bare.startsWith('./') || bare.startsWith('../');
  const rename = renamesByTarget.get(isRelative ? path.posix.normalize(path.posix.join(path.posix.dirname(importer), bare)) : bare);
  if (!rename) return undefined;

  const newTarget = rename.to.replace(/\.(ts|tsx)$/, '');
  if (!isRelative) return { specifier: `${newTarget}${jsSuffix}`, rename };
  const relative = path.posix.relative(path.posix.dirname(importer), newTarget);
  return { specifier: `${relative.startsWith('.') ? relative : `./${relative}`}${jsSuffix}`, rename };
}
