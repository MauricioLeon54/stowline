#!/usr/bin/env node
// @ts-check
// Usage, from the repository root:
//   keelson                        check (CI / lint): fails on any violation missing from the baseline
//   keelson --update               rewrite the baseline, dropping fixed entries only
//   keelson --update --allow-new   adopt keelson: freeze every current violation as legacy
//   keelson --report               list every violation, by rule
//   keelson --json                 every violation as JSON
import { loadConfig } from '../src/loadConfig.mjs';
import { runKeelson } from '../src/runKeelson.mjs';

const args = new Set(process.argv.slice(2));
const KNOWN = new Set(['--update', '--allow-new', '--report', '--json']);
const unknown = [...args].filter(arg => !KNOWN.has(arg));
if (unknown.length > 0) {
  console.error(`keelson: unknown arguments: ${unknown.join(' ')}`);
  process.exit(2);
}

const root = process.cwd();
const mode = args.has('--json') ? 'json' : args.has('--report') ? 'report' : args.has('--update') ? 'update' : 'check';
try {
  const { exitCode, output } = runKeelson({ root, config: await loadConfig(root), mode, allowNew: args.has('--allow-new') });
  (exitCode === 0 ? process.stdout : process.stderr).write(`${output}\n`);
  process.exitCode = exitCode;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
