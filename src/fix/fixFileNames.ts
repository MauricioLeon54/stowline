import path from 'node:path';

import { applyFileRenames } from 'src/fix/applyFileRenames';
import { planFileRenames } from 'src/fix/planFileRenames';
import { planPlacementMoves } from 'src/fix/planPlacementMoves';
import type { RunResult } from 'src/types/RunResult';
import type { StowlineConfig } from 'src/types/StowlineConfig';

type FixFileNamesRequest = {
  root: string;
  config: StowlineConfig;
  files: Array<string>;
  /** Print the plan without touching a file. */
  isDryRun: boolean;
};

/** `--fix`: renames single-export files breaking `file-name` after their export, moves misplaced files of a `placements` rule with `moveFrom`, and rewrites their importers. */
export function fixFileNames({ root, config, files, isDryRun }: FixFileNamesRequest): RunResult {
  const named = planFileRenames(root, files, config);
  // A file renamed in this run is moved on the next one, so one rename never has two targets.
  const renamedFiles = new Set(named.renames.map(({ from }) => from));
  const taken = new Set(named.renames.map(({ to }) => to.toLowerCase()));
  const moved = planPlacementMoves(
    root,
    files.filter(file => !renamedFiles.has(file)),
    config,
    taken
  );
  const renames = [...named.renames, ...moved.renames];
  const skipped = [...named.skipped, ...moved.skipped];
  const counts = isDryRun ? undefined : applyFileRenames(root, renames, path.join(root, config.baseline), config.aliases);
  const lines = renames.map(rename => `  ${rename.from} → ${rename.to}${counts ? ` (${counts.get(rename) ?? 0} imports)` : ''}`);
  const header = `${isDryRun ? 'would rename' : 'renamed'} ${renames.length} files`;
  const skippedLines = skipped.length > 0 ? [`\nskipped ${skipped.length}:`, ...skipped.map(line => `  ${line}`)] : [];
  const next = isDryRun || renames.length === 0 ? [] : ['\nRun your type check and import sorter (renamed specifiers may change import order), then `stowline --update` to lock the gain.'];
  return { exitCode: 0, output: [header, ...lines, ...skippedLines, ...next].join('\n') };
}
