#!/usr/bin/env node
// Usage, from the repository root:
//   keelson                        check (CI / lint): fails on any violation missing from the baseline
//   keelson --update               rewrite the baseline, dropping fixed entries only
//   keelson --update --allow-new   adopt keelson: freeze every current violation as legacy
//   keelson --report               list every violation, by rule
//   keelson --json                 every violation as JSON
import { loadConfig } from 'src/config/loadConfig';
import { runKeelson } from 'src/run/runKeelson';
import type { Mode } from 'src/types/Mode';

const KNOWN_ARGUMENTS = new Set(['--update', '--allow-new', '--report', '--json']);
const args = new Set(process.argv.slice(2));
const unknownArguments = [...args].filter(arg => !KNOWN_ARGUMENTS.has(arg));

if (unknownArguments.length > 0) {
  console.error(`keelson: unknown arguments: ${unknownArguments.join(' ')}`);
  process.exitCode = 2;
} else {
  const root = process.cwd();
  const mode: Mode = args.has('--json') ? 'json' : args.has('--report') ? 'report' : args.has('--update') ? 'update' : 'check';
  try {
    const { exitCode, output } = runKeelson({ root, config: await loadConfig(root), mode, allowNew: args.has('--allow-new') });
    (exitCode === 0 ? process.stdout : process.stderr).write(`${output}\n`);
    process.exitCode = exitCode;
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 2;
  }
}
