import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { DEFAULT_EXCLUDE } from 'src/constants/DEFAULT_EXCLUDE';
import type { StowlineConfig } from 'src/types/StowlineConfig';

/** Tracked and untracked-but-not-ignored files with the configured extensions under the configured prefixes. */
export function listSourceFiles(root: string, { include, exclude, extensions }: StowlineConfig): Array<string> {
  const excludePatterns = [...DEFAULT_EXCLUDE, ...exclude.map(pattern => new RegExp(pattern))];
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
    .split('\n')
    .filter(
      file =>
        extensions.some(extension => file.endsWith(extension)) &&
        include.some(prefix => file.startsWith(prefix)) &&
        !excludePatterns.some(pattern => pattern.test(file)) &&
        fs.existsSync(path.join(root, file))
    );
}
