import { RULES } from 'src/constants/RULES';
import type { CliOptions } from 'src/types/CliOptions';
import type { RuleName } from 'src/types/RuleName';

const FLAGS = new Set(['--update', '--allow-new', '--report', '--json', '--fix', '--dry-run', '--all']);
const VALUE_OPTIONS = new Set(['--path', '--rule']);

/** The command-line options; throws on an unknown argument, a missing value or an unknown rule. */
export function parseArguments(argv: Array<string>): CliOptions {
  const flags = new Set<string>();
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index] ?? '';
    if (FLAGS.has(arg)) flags.add(arg);
    else if (VALUE_OPTIONS.has(arg)) {
      const value = argv[++index];
      if (value === undefined || value.startsWith('--')) throw new Error(`stowline: ${arg} needs a value`);
      values.set(arg, value);
    } else throw new Error(`stowline: unknown argument: ${arg}`);
  }
  const rule = values.get('--rule');
  if (rule !== undefined && !(rule in RULES)) throw new Error(`stowline: unknown rule: ${rule}`);
  const mode = flags.has('--fix') ? 'fix' : flags.has('--json') ? 'json' : flags.has('--report') ? 'report' : flags.has('--update') ? 'update' : 'check';
  return { mode, allowNew: flags.has('--allow-new'), isDryRun: flags.has('--dry-run'), showAll: flags.has('--all'), pathPrefix: values.get('--path'), rule: rule as RuleName | undefined };
}
