import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { IMPORTER_EXTENSIONS } from 'src/constants/IMPORTER_EXTENSIONS';
import { rewriteSpecifier } from 'src/fix/rewriteSpecifier';
import { readBaseline } from 'src/run/readBaseline';
import { splitKey } from 'src/run/splitKey';
import type { FileRename } from 'src/types/FileRename';

/** Renames the files, rewrites every specifier pointing at them and moves their baseline entries. Returns how many specifiers each rename rewrote. */
export function applyFileRenames(root: string, renames: Array<FileRename>, baselinePath: string, aliases: Record<string, string> = {}): Map<FileRename, number> {
  const renamesByTarget = new Map(renames.map(rename => [rename.from.replace(/\.(ts|tsx)$/, ''), rename]));
  const rewriteCounts = new Map<FileRename, number>(renames.map(rename => [rename, 0]));
  const listFiles = (...options: Array<string>) => execFileSync('git', ['ls-files', ...options], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }).split('\n');
  const files = listFiles('--cached', '--others', '--exclude-standard');
  const packageRoots = files.filter(file => file.endsWith('/package.json')).map(file => file.slice(0, -'package.json'.length));
  const importers = files.filter(file => IMPORTER_EXTENSIONS.some(extension => file.endsWith(extension)) && fs.existsSync(path.join(root, file)));

  for (const importer of importers) {
    const importerPath = path.join(root, importer);
    const text = fs.readFileSync(importerPath, 'utf8');
    const next = text.replace(/(['"`])([^'"`\n$]+)\1/g, (quoted, quote: string, specifier: string) => {
      const rewritten = rewriteSpecifier(specifier, importer, renamesByTarget, aliases, packageRoots);
      if (!rewritten) return quoted;
      rewriteCounts.set(rewritten.rename, (rewriteCounts.get(rewritten.rename) ?? 0) + 1);
      return `${quote}${rewritten.specifier}${quote}`;
    });
    if (next !== text) fs.writeFileSync(importerPath, next);
  }

  const tracked = new Set(listFiles('--cached'));
  for (const { from, to } of renames) {
    // Git on a case-insensitive file system never notices a case-only rename: it has to be told, or CI on Linux misses the file.
    if (from.toLowerCase() === to.toLowerCase() && tracked.has(from)) {
      execFileSync('git', ['mv', '-f', from, to], { cwd: root });
      continue;
    }
    // Through a temporary name, so a case-only rename also works on case-insensitive file systems.
    const temporary = path.join(root, `${to}.stowline-rename`);
    fs.mkdirSync(path.dirname(temporary), { recursive: true });
    fs.renameSync(path.join(root, from), temporary);
    fs.renameSync(temporary, path.join(root, to));
  }

  if (fs.existsSync(baselinePath)) {
    const newPathOf = new Map(renames.map(({ from, to }) => [from, to]));
    const baseline = readBaseline(baselinePath).map(key => {
      const { file } = splitKey(key);
      return `${key.slice(0, key.length - file.length)}${newPathOf.get(file) ?? file}`;
    });
    fs.writeFileSync(baselinePath, `${JSON.stringify(baseline.sort(), null, 2)}\n`);
  }
  return rewriteCounts;
}
