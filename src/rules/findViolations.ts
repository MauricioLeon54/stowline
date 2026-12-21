import path from 'node:path';

import { EXEMPT_MARKER } from 'src/constants/EXEMPT_MARKER';
import { MISSPELLINGS } from 'src/constants/MISSPELLINGS';
import { readModule } from 'src/module/readModule';
import { findLayerViolations } from 'src/rules/findLayerViolations';
import { unrelatedTypes } from 'src/rules/unrelatedTypes';
import type { StowlineConfig } from 'src/types/StowlineConfig';
import type { Violation } from 'src/types/Violation';

/** Every rule a file breaks. `file` is repository-relative and `text` its contents. */
export function findViolations(file: string, text: string, config: StowlineConfig): Array<Violation> {
  const base = path.basename(file).replace(/\.(ts|tsx)$/, '');
  const { exports, isBarrel, hasDefault, imports } = readModule(file, text);
  const violations: Array<Violation> = [];
  const misspelling = new RegExp([...MISSPELLINGS, ...config.misspellings].join('|'), 'i');

  const relativeImport = imports.find(specifier => specifier.startsWith('./') || specifier.startsWith('../'));
  if (relativeImport) violations.push(['relative-imports', relativeImport]);
  for (const forbidden of findLayerViolations(file, imports, config.layers)) violations.push(['layer-imports', forbidden]);
  if (config.dbFolder && file.startsWith(config.dbFolder) && !file.includes('/mapper/') && /(?:Doc|ToDoc|FromDoc)$|^mapDocTo/.test(base)) violations.push(['db-mapper-folder', base]);
  const constObject = exports.find(({ isConstObject }) => isConstObject);
  if (constObject && !/(^|\/)constants\//.test(file)) violations.push(['constant-folder', constObject.name]);
  for (const { name } of exports) if (misspelling.test(name)) violations.push(['spelling', name]);

  // Entry files named by a host (Lambda `handler`), index/barrel files and default exports keep their shape.
  const isLambdaEntry = exports.some(({ name, isType }) => name === 'handler' && !isType);
  if (EXEMPT_MARKER.test(text) || isBarrel || hasDefault || isLambdaEntry || base === 'index' || exports.length === 0) return withoutDisabled(violations, config);

  const values = exports.filter(({ isType }) => !isType);
  const types = exports.filter(({ isType }) => isType);
  const inTypesFolder = /(^|\/)types\//.test(file);
  // A constants file is named after its type and holds the plural object (ActivationStatus.ts → ActivationStatuses).
  const pluralOf = (name: string) => [`${name}s`, `${name}es`, `${name.replace(/y$/, '')}ies`];
  const [firstValue] = values;
  const [firstType] = types;
  if (firstValue && !values.some(({ name }) => name === base || pluralOf(base).includes(name))) violations.push(['file-name', firstValue.name]);
  if (firstType && values.length === 0 && !inTypesFolder && !types.some(({ name }) => name === base)) violations.push(['type-file-name', firstType.name]);
  if (values.length > config.maxValueExports) violations.push(['value-exports', String(values.length)]);
  const stray = unrelatedTypes(base, types);
  if (stray.length > 0 && stray.length < types.length + (values.length > 0 ? 1 : 0)) {
    const strayNames = stray.map(({ name }) => name).join(',');
    if (values.length > 0) violations.push(['mixed-types', strayNames]);
    else if (!config.allowUnrelatedTypes.includes(file)) violations.push(['unrelated-types', strayNames]);
  }
  return withoutDisabled(violations, config);
}

function withoutDisabled(violations: Array<Violation>, { rules }: StowlineConfig): Array<Violation> {
  return violations.filter(([rule]) => rules[rule] !== 'off');
}
