import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { CONFIG_REFERENCE_EXTENSIONS } from 'src/constants/CONFIG_REFERENCE_EXTENSIONS';

/** For each config-like tracked file, its text: read once per `--fix` run. */
export function findConfigReferences(root: string): Array<{ file: string; text: string }> {
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
    .split('\n')
    .filter(file => CONFIG_REFERENCE_EXTENSIONS.some(extension => file.endsWith(extension)) && !file.endsWith('stowline-baseline.json') && fs.existsSync(path.join(root, file)))
    .map(file => ({ file, text: fs.readFileSync(path.join(root, file), 'utf8') }));
}
