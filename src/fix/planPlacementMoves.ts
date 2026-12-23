import fs from 'node:fs';
import path from 'node:path';

import type { RenamePlan } from 'src/types/RenamePlan';
import type { StowlineConfig } from 'src/types/StowlineConfig';

/** Misplaced files under a placement's `moveFrom`, moved to its `path` keeping the rest of their path. */
export function planPlacementMoves(root: string, files: Array<string>, { placements }: StowlineConfig, taken: Set<string>): RenamePlan {
  const plan: RenamePlan = { renames: [], skipped: [] };
  for (const file of files.filter(candidate => /\.(ts|tsx)$/.test(candidate))) {
    const base = path.posix.basename(file).replace(/\.(ts|tsx)$/, '');
    const placement = placements.find(({ files: pattern, path: folder }) => new RegExp(pattern).test(base) && !file.startsWith(folder));
    if (!placement?.moveFrom || !file.startsWith(placement.moveFrom)) continue;
    const to = `${placement.path}${file.slice(placement.moveFrom.length)}`;
    if (taken.has(to.toLowerCase()) || fs.existsSync(path.join(root, to))) {
      plan.skipped.push(`${file}: ${to} already exists`);
      continue;
    }
    taken.add(to.toLowerCase());
    plan.renames.push({ from: file, to });
  }
  return plan;
}
