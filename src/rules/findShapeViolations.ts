import { allowedExportNames } from 'src/rules/allowedExportNames';
import { findConstantFamilyViolations } from 'src/rules/findConstantFamilyViolations';
import { unrelatedTypes } from 'src/rules/unrelatedTypes';
import type { ExportedName } from 'src/types/ExportedName';
import type { StowlineConfig } from 'src/types/StowlineConfig';
import type { Violation } from 'src/types/Violation';

/** The rules about a file's shape (name, export count, types), which `stowline:exempt` skips. */
export function findShapeViolations(file: string, base: string, exports: Array<ExportedName>, config: StowlineConfig): Array<Violation> {
  const violations: Array<Violation> = [];
  const values = exports.filter(({ isType }) => !isType);
  const types = exports.filter(({ isType }) => isType);
  const inTypesFolder = /(^|\/)types\//.test(file);
  const allowedNames = allowedExportNames(file, base, config);
  const [firstValue] = values;
  const [firstType] = types;

  const isConstantsFile = config.constantFamilies.some(folder => file.startsWith(folder));
  if (isConstantsFile) violations.push(...findConstantFamilyViolations(base, values, allowedNames));
  else if (firstValue && !values.some(({ name }) => allowedNames.includes(name))) violations.push(['file-name', firstValue.name]);
  if (firstType && values.length === 0 && !inTypesFolder && !types.some(({ name }) => name === base)) violations.push(['type-file-name', firstType.name]);
  if (values.length > config.maxValueExports) violations.push(['value-exports', String(values.length)]);
  const stray = unrelatedTypes(base, types);
  if (stray.length > 0 && stray.length < types.length + (values.length > 0 ? 1 : 0)) {
    const strayNames = stray.map(({ name }) => name).join(',');
    if (values.length > 0) {
      if (!config.typeHomes.some(folder => file.startsWith(folder))) violations.push(['mixed-types', strayNames]);
    } else if (!config.allowUnrelatedTypes.includes(file)) violations.push(['unrelated-types', strayNames]);
  }
  return violations;
}
