import type { StowlineConfig } from 'src/types/StowlineConfig';
import { toConstantCase } from 'src/utils/toConstantCase';

/**
 * Names a file's exported code may use: the file name, the plural object of a constants file
 * (ActivationStatus.ts → ActivationStatuses), both in constant case (appVersion.ts → APP_VERSION) and the
 * configured patterns (cartStore.ts → useCartStore).
 */
export function allowedExportNames(file: string, base: string, { exportNames }: StowlineConfig): Array<string> {
  const capitalized = base.charAt(0).toUpperCase() + base.slice(1);
  const patterns = exportNames.filter(({ path }) => file.startsWith(path)).map(({ pattern }) => pattern.replaceAll('{name}', base).replaceAll('{Name}', capitalized));
  const names = [base, `${base}s`, `${base}es`, `${base.replace(/y$/, '')}ies`];
  return [...names, ...names.map(toConstantCase), ...patterns];
}
