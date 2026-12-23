import { RULES } from 'src/constants/RULES';
import { splitKey } from 'src/run/splitKey';
import type { StowlineConfig } from 'src/types/StowlineConfig';

/** The failure message: each new violation with its rule, then where the rules are explained. */
export function describeAdded(added: Array<string>, current: Map<string, string>, { layers, placements, docs }: StowlineConfig): string {
  const lines = ['New structure violations:'];
  for (const key of added) {
    const { rule, file } = splitKey(key);
    const detail = current.get(key) ?? '';
    const layerMessage = rule === 'layer-imports' ? layers.find(({ target, forbid }) => file.startsWith(target) && forbid.includes(detail))?.message : undefined;
    const placementMessage = rule === 'placement' ? placements.find(({ path }) => path === detail)?.message : undefined;
    lines.push(`  ${file}  [${rule}: ${detail}] ${layerMessage ?? placementMessage ?? RULES[rule]}`);
  }
  lines.push(`\nFix them (see ${docs}). Never add to the baseline to silence a new file.`);
  return lines.join('\n');
}
