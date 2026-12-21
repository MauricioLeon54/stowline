import type { RuleName } from 'src/types/RuleName';

/** A baseline key is `rule path`; the path may contain spaces. */
export function splitKey(key: string): { rule: RuleName; file: string } {
  const space = key.indexOf(' ');
  return { rule: key.slice(0, space) as RuleName, file: key.slice(space + 1) };
}
