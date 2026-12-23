import { RULES } from 'src/constants/RULES';
import { splitKey } from 'src/run/splitKey';
import type { RuleName } from 'src/types/RuleName';

/** Every violation by rule, at most `limit` per rule; rules without violations are left out. */
export function describeReport(current: Map<string, string>, limit: number): string {
  const ruleNames = Object.keys(RULES) as Array<RuleName>;
  return ruleNames
    .flatMap(ruleName => {
      const hits = [...current].filter(([key]) => splitKey(key).rule === ruleName);
      if (hits.length === 0) return [];
      return [`\n${ruleName} (${hits.length}): ${RULES[ruleName]}`, ...hits.slice(0, limit).map(([key, detail]) => `  ${splitKey(key).file}  [${detail}]`)];
    })
    .join('\n');
}
