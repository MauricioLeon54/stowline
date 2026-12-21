import { RULES } from 'src/constants/RULES';
import { splitKey } from 'src/run/splitKey';
import type { RuleName } from 'src/types/RuleName';

/** Every violation by rule, at most 40 per rule. */
export function describeReport(current: Map<string, string>): string {
  const ruleNames = Object.keys(RULES) as Array<RuleName>;
  return ruleNames
    .flatMap(ruleName => {
      const hits = [...current].filter(([key]) => splitKey(key).rule === ruleName);
      return [`\n${ruleName} (${hits.length}): ${RULES[ruleName]}`, ...hits.slice(0, 40).map(([key, detail]) => `  ${splitKey(key).file}  [${detail}]`)];
    })
    .join('\n');
}
