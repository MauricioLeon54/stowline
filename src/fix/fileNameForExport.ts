import type { StowlineConfig } from 'src/types/StowlineConfig';

/** The file name an export asks for: its own name, or the `{name}` an `exportNames` pattern of the folder gives (useCartStore → cartStore). */
export function fileNameForExport(file: string, exportName: string, { exportNames }: StowlineConfig): string {
  for (const { pattern } of exportNames.filter(rule => file.startsWith(rule.path))) {
    const [before = '', after = ''] = pattern.split(/\{name\}|\{Name\}/);
    if (!exportName.startsWith(before) || !exportName.endsWith(after) || exportName.length <= before.length + after.length) continue;
    const name = exportName.slice(before.length, exportName.length - after.length);
    return pattern.includes('{Name}') ? name.charAt(0).toLowerCase() + name.slice(1) : name;
  }
  return exportName;
}
