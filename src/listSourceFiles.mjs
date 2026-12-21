// @ts-check
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_EXCLUDE = [/\.d\.ts$/, /(\.test\.|\.spec\.)/, /(^|\/)(test|tests|__tests__|e2e|scripts|android|ios|node_modules|dist)\//, /\.config\./];

/**
 * Tracked and untracked-but-not-ignored `.ts`/`.tsx` files under the configured prefixes.
 * @param {string} root
 * @param {import('./defaultConfig.mjs').KeelsonConfig} config
 * @returns {Array<string>}
 */
export function listSourceFiles(root, { include, exclude }) {
  const excludePatterns = [...DEFAULT_EXCLUDE, ...exclude.map(pattern => new RegExp(pattern))];
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
    .split('\n')
    .filter(file => /\.(ts|tsx)$/.test(file) && include.some(prefix => file.startsWith(prefix)) && !excludePatterns.some(pattern => pattern.test(file)) && fs.existsSync(path.join(root, file)));
}
