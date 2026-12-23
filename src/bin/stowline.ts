#!/usr/bin/env node
// Usage, from the repository root:
//   stowline                        check (CI / lint): fails on any violation missing from the baseline
//   stowline --update               rewrite the baseline, dropping fixed entries only
//   stowline --update --allow-new   adopt stowline: freeze every current violation as legacy
//   stowline --report [--all]       list every violation, by rule (40 per rule unless --all)
//   stowline --json                 every violation as JSON
//   stowline --fix [--dry-run]      rename single-export files after their export and rewrite their importers
// --path <prefix> limits report, json and fix to files under a path; --rule <name> limits report and json to one rule.
import { loadConfig } from 'src/config/loadConfig';
import { listSourceFiles } from 'src/files/listSourceFiles';
import { fixFileNames } from 'src/fix/fixFileNames';
import { parseArguments } from 'src/run/parseArguments';
import { runStowline } from 'src/run/runStowline';

try {
  const root = process.cwd();
  const options = parseArguments(process.argv.slice(2));
  const config = await loadConfig(root);
  const files = listSourceFiles(root, config).filter(file => options.mode === 'check' || options.mode === 'update' || !options.pathPrefix || file.startsWith(options.pathPrefix));
  const { exitCode, output } =
    options.mode === 'fix'
      ? fixFileNames({ root, config, files, isDryRun: options.isDryRun })
      : runStowline({ root, config, mode: options.mode, allowNew: options.allowNew, files, rule: options.rule, showAll: options.showAll });
  (exitCode === 0 ? process.stdout : process.stderr).write(`${output}\n`);
  process.exitCode = exitCode;
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
