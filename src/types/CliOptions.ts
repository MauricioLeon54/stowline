import type { Mode } from 'src/types/Mode';
import type { RuleName } from 'src/types/RuleName';

export type CliOptions = {
  mode: Mode;
  allowNew: boolean;
  isDryRun: boolean;
  /** `--report` without the 40-per-rule limit. */
  showAll: boolean;
  /** Only files under this path (report, json, fix). */
  pathPrefix: string | undefined;
  /** Only this rule (report, json). */
  rule: RuleName | undefined;
};
