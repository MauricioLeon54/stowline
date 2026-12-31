import fs from 'node:fs';
import path from 'node:path';

import { listSourceFiles } from 'src/files/listSourceFiles';
import { findViolations } from 'src/rules/findViolations';
import { describeAdded } from 'src/run/describeAdded';
import { describeReport } from 'src/run/describeReport';
import { readBaseline } from 'src/run/readBaseline';
import { splitKey } from 'src/run/splitKey';
import type { Mode } from 'src/types/Mode';
import type { RuleName } from 'src/types/RuleName';
import type { RunResult } from 'src/types/RunResult';
import type { StowlineConfig } from 'src/types/StowlineConfig';

type RunStowlineRequest = {
  root: string;
  config: StowlineConfig;
  mode: Exclude<Mode, 'fix'>;
  allowNew?: boolean;
  /** Report and json only: just this rule. */
  rule?: RuleName | undefined;
  /** Report only: every violation instead of 40 per rule. */
  showAll?: boolean;
  /** Defaults to the repository's source files. */
  files?: Array<string>;
};

/**
 * Checks the repository against its baseline. Baseline entries are `rule path`: counts and names are not part
 * of the key, so a legacy file that shrinks never fails (with `strict`, a layer entry names its layer). The baseline may only shrink unless `allowNew` is given.
 */
export function runStowline({ root, config, mode, allowNew = false, rule, showAll = false, files = listSourceFiles(root, config) }: RunStowlineRequest): RunResult {
  const current = new Map<string, string>();
  for (const file of files)
    for (const [rule, detail] of findViolations(file, fs.readFileSync(path.join(root, file), 'utf8'), config))
      current.set(rule === 'layer-imports' && config.strict ? `${rule}:${detail} ${file}` : `${rule} ${file}`, detail);

  if (mode === 'json' || mode === 'report') {
    const listed = new Map([...current].filter(([key]) => !rule || splitKey(key).rule === rule));
    if (mode === 'json') return { exitCode: 0, output: JSON.stringify([...listed].map(([key, detail]) => ({ ...splitKey(key), detail }))) };
    return { exitCode: 0, output: describeReport(listed, showAll ? Infinity : 40) };
  }

  const baselinePath = path.join(root, config.baseline);
  const baseline = new Set(readBaseline(baselinePath));
  const added = [...current.keys()].filter(key => !baseline.has(key)).sort();
  const fixed = [...baseline].filter(key => !current.has(key));

  if (mode === 'update') {
    const next = allowNew ? [...current.keys()] : [...baseline].filter(key => current.has(key));
    fs.writeFileSync(baselinePath, `${JSON.stringify(next.sort(), null, 2)}\n`);
    const summary = `baseline: ${next.length} legacy violations (${fixed.length} fixed dropped${allowNew ? `, ${added.length} added` : ''})`;
    if (!allowNew && added.length > 0) return { exitCode: 1, output: `${summary}\n${describeAdded(added, current, config)}` };
    return { exitCode: 0, output: summary };
  }

  if (added.length > 0) return { exitCode: 1, output: describeAdded(added, current, config) };
  const fixedLine = fixed.length > 0 ? [`${fixed.length} baseline entries are fixed: run \`stowline --update\` to lock the gain.`] : [];
  return { exitCode: 0, output: [...fixedLine, `stowline ok: ${baseline.size - fixed.length} legacy violations remain`].join('\n') };
}
