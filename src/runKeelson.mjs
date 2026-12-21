// @ts-check
import fs from 'node:fs';
import path from 'node:path';

import { findViolations } from './findViolations.mjs';
import { listSourceFiles } from './listSourceFiles.mjs';
import { RULES } from './rules.mjs';

/** @typedef {'check' | 'update' | 'report' | 'json'} Mode */

/**
 * Checks the repository against its baseline. Baseline entries are `rule path`: counts and names
 * are not part of the key, so a legacy file that shrinks never fails. The baseline may only shrink
 * unless `allowNew` is given.
 * @param {object} options
 * @param {string} options.root
 * @param {import('./defaultConfig.mjs').KeelsonConfig} options.config
 * @param {Mode} options.mode
 * @param {boolean} [options.allowNew]
 * @param {Array<string>} [options.files] Defaults to the repository's source files.
 * @returns {{ exitCode: number, output: string }}
 */
export function runKeelson({ root, config, mode, allowNew = false, files = listSourceFiles(root, config) }) {
  /** @type {Map<string, string>} */
  const current = new Map();
  for (const file of files) for (const [rule, detail] of findViolations(file, fs.readFileSync(path.join(root, file), 'utf8'), config)) current.set(`${rule} ${file}`, detail);
  /** @param {string} key */
  const ruleOf = key => /** @type {keyof typeof RULES} */ (key.split(' ')[0]);
  /** @param {string} key */
  const fileOf = key => key.slice(key.indexOf(' ') + 1);

  if (mode === 'json') return { exitCode: 0, output: JSON.stringify([...current].map(([key, detail]) => ({ rule: ruleOf(key), file: fileOf(key), detail }))) };
  if (mode === 'report') {
    const lines = Object.keys(RULES).flatMap(rule => {
      const hits = [...current].filter(([key]) => ruleOf(key) === rule);
      return [`\n${rule} (${hits.length}): ${RULES[/** @type {keyof typeof RULES} */ (rule)]}`, ...hits.slice(0, 40).map(([key, detail]) => `  ${fileOf(key)}  [${detail}]`)];
    });
    return { exitCode: 0, output: lines.join('\n') };
  }

  const baselinePath = path.join(root, config.baseline);
  const baseline = new Set(fs.existsSync(baselinePath) ? readBaseline(baselinePath) : []);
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
  const lines = [];
  if (fixed.length > 0) lines.push(`${fixed.length} baseline entries are fixed: run \`keelson --update\` to lock the gain.`);
  lines.push(`keelson ok: ${baseline.size - fixed.length} legacy violations remain`);
  return { exitCode: 0, output: lines.join('\n') };
}

/** @param {string} baselinePath */
function readBaseline(baselinePath) {
  const parsed = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  if (!Array.isArray(parsed) || parsed.some(entry => typeof entry !== 'string')) throw new Error(`keelson: ${baselinePath} must be a JSON array of strings`);
  return parsed;
}

/**
 * @param {Array<string>} added
 * @param {Map<string, string>} current
 * @param {import('./defaultConfig.mjs').KeelsonConfig} config
 */
function describeAdded(added, current, config) {
  const lines = ['New structure violations:'];
  for (const key of added) {
    const rule = /** @type {keyof typeof RULES} */ (key.split(' ')[0]);
    const file = key.slice(rule.length + 1);
    const layerMessage = rule === 'layer-imports' ? config.layers.find(({ target, forbid }) => file.startsWith(target) && forbid.includes(current.get(key) ?? ''))?.message : undefined;
    lines.push(`  ${file}  [${rule}: ${current.get(key)}] ${layerMessage ?? RULES[rule]}`);
  }
  lines.push(`\nFix them (see ${config.docs}). Never add to the baseline to silence a new file.`);
  return lines.join('\n');
}
