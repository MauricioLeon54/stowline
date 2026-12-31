import { EXEMPT_MARKER } from 'src/constants/EXEMPT_MARKER';
import { MISSPELLINGS } from 'src/constants/MISSPELLINGS';
import { moduleBaseName } from 'src/files/moduleBaseName';
import { collectRoutePaths } from 'src/module/collectRoutePaths';
import { extractVueScript } from 'src/module/extractVueScript';
import { readModule } from 'src/module/readModule';
import { findLayerViolations } from 'src/rules/findLayerViolations';
import { findRoutePathViolations } from 'src/rules/findRoutePathViolations';
import { findShapeViolations } from 'src/rules/findShapeViolations';
import type { StowlineConfig } from 'src/types/StowlineConfig';
import type { Violation } from 'src/types/Violation';

/** Every rule a file breaks. `file` is repository-relative and `text` its contents. */
export function findViolations(file: string, text: string, config: StowlineConfig): Array<Violation> {
  const isVue = file.endsWith('.vue');
  const base = moduleBaseName(file);
  const { exports, isBarrel, hasDefault, imports, source } = readModule(isVue ? `${file}.ts` : file, isVue ? extractVueScript(text) : text, config.strict);
  const violations: Array<Violation> = [];
  const misspelling = new RegExp([...MISSPELLINGS, ...config.misspellings].join('|'), 'i');

  const relativeImport = imports.find(specifier => specifier.startsWith('./') || specifier.startsWith('../'));
  if (relativeImport) violations.push(['relative-imports', relativeImport]);
  for (const forbidden of findLayerViolations(file, imports, config.layers, config.aliases, config.strict)) violations.push(['layer-imports', forbidden]);
  if (config.routes && file.startsWith(config.routes.target)) {
    const badSegments = findRoutePathViolations(collectRoutePaths(source, config.routes.calls), misspelling, config.routes.wordPattern);
    if (badSegments.length > 0) violations.push(['route-path', badSegments.join(',')]);
  }
  // A component is named by its file and exported by default: only its imports are checked.
  if (isVue) return withoutDisabled(violations, config);

  const placement = config.placements.find(({ files, path: folder }) => new RegExp(files).test(base) && !file.startsWith(folder));
  if (placement) violations.push(['placement', placement.path]);

  if (config.dbFolder && file.startsWith(config.dbFolder) && !file.includes('/mapper/') && /(?:Doc|ToDoc|FromDoc)$|^mapDocTo/.test(base)) violations.push(['db-mapper-folder', base]);
  const constObject = exports.find(({ isConstObject }) => isConstObject);
  if (constObject && !/(^|\/)constants\//.test(file)) violations.push(['constant-folder', constObject.name]);
  for (const { name } of exports) if (misspelling.test(name)) violations.push(['spelling', name]);

  // Entry files named by a host (Lambda `handler`), index/barrel files and default exports keep their shape.
  const isLambdaEntry = exports.some(({ name, isType }) => name === 'handler' && !isType);
  if (isBarrel || hasDefault || isLambdaEntry || base === 'index' || exports.length === 0) return withoutDisabled(violations, config);

  const shapeViolations = findShapeViolations(file, base, exports, config);
  if (EXEMPT_MARKER.test(text)) {
    if (shapeViolations.length === 0) violations.push(['stale-exempt', 'no shape rule to skip']);
    return withoutDisabled(violations, config);
  }
  return withoutDisabled([...violations, ...shapeViolations], config);
}

function withoutDisabled(violations: Array<Violation>, { rules }: StowlineConfig): Array<Violation> {
  return violations.filter(([rule]) => rules[rule] !== 'off');
}
