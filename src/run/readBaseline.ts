import fs from 'node:fs';

/** The baseline entries (`rule path`), or none when the file does not exist yet. */
export function readBaseline(baselinePath: string): Array<string> {
  if (!fs.existsSync(baselinePath)) return [];
  const parsed: unknown = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  if (!Array.isArray(parsed) || parsed.some(entry => typeof entry !== 'string')) throw new Error(`stowline: ${baselinePath} must be a JSON array of strings`);
  return parsed as Array<string>;
}
