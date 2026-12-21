#!/usr/bin/env node
// Usage, from the repository root:
//   stowline                        check (CI / lint): fails on any violation missing from the baseline
//   stowline --update               rewrite the baseline, dropping fixed entries only
//   stowline --update --allow-new   adopt stowline: freeze every current violation as legacy
//   stowline --report               list every violation, by rule
//   stowline --json                 every violation as JSON
import { loadConfig } from 'src/config/loadConfig';
import { runStowline } from 'src/run/runStowline';
import type { Mode } from 'src/types/Mode';

const KNOWN_ARGUMENTS = new Set(['--update', '--allow-new', '--report', '--json']);
const args = new Set(process.argv.slice(2));
const unknownArguments = [...args].filter(arg => !KNOWN_ARGUMENTS.has(arg));

if (unknownArguments.length > 0) {
  console.error(`stowline: unknown arguments: ${unknownArguments.join(' ')}`);
  process.exitCode = 2;
} else {
  const root = process.cwd();
  const mode: Mode = args.has('--json') ? 'json' : args.has('--report') ? 'report' : args.has('--update') ? 'update' : 'check';
  try {
    const { exitCode, output } = runStowline({ root, config: await loadConfig(root), mode, allowNew: args.has('--allow-new') });
    (exitCode === 0 ? process.stdout : process.stderr).write(`${output}\n`);
    process.exitCode = exitCode;
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 2;
  }
}
