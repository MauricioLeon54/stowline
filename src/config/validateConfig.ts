import { defaultConfig } from 'src/constants/defaultConfig';
import { RULES } from 'src/constants/RULES';
import type { StowlineConfig } from 'src/types/StowlineConfig';

/** Fills in the defaults. Unknown keys and rule names fail, so a typo never silently disables a check. */
export function validateConfig(loaded: Record<string, unknown>): StowlineConfig {
  const unknownKeys = Object.keys(loaded).filter(key => !(key in defaultConfig));
  if (unknownKeys.length > 0) throw new Error(`stowline: unknown config keys: ${unknownKeys.join(', ')}`);
  const config: StowlineConfig = { ...defaultConfig, ...loaded };
  const unknownRules = Object.keys(config.rules).filter(rule => !(rule in RULES));
  if (unknownRules.length > 0) throw new Error(`stowline: unknown rules: ${unknownRules.join(', ')}`);
  if (typeof config.strict !== 'boolean') throw new Error('stowline: strict must be true or false');
  if (!Number.isInteger(config.maxValueExports) || config.maxValueExports < 1) throw new Error('stowline: maxValueExports must be a positive integer');
  for (const layer of config.layers)
    if (typeof layer.target !== 'string' || !Array.isArray(layer.forbid) || layer.forbid.length === 0) throw new Error('stowline: each layer needs a target and a non-empty forbid list');
  for (const { path, pattern } of config.exportNames)
    if (typeof path !== 'string' || typeof pattern !== 'string' || !/\{name\}|\{Name\}/.test(pattern))
      throw new Error('stowline: each exportNames entry needs a path and a pattern containing {name} or {Name}');
  for (const { files, path, moveFrom } of config.placements) {
    if (typeof files !== 'string' || typeof path !== 'string' || !path.endsWith('/') || (moveFrom !== undefined && (typeof moveFrom !== 'string' || !moveFrom.endsWith('/'))))
      throw new Error('stowline: each placements entry needs files (a regular expression) and a path ending in /; moveFrom, when given, ends in /');
    new RegExp(files);
  }
  if (!Array.isArray(config.constantFamilies) || config.constantFamilies.some(folder => typeof folder !== 'string' || !folder.endsWith('/')))
    throw new Error("stowline: constantFamilies lists folders ending in /, such as ['src/constants/']");
  if (!Array.isArray(config.typeHomes) || config.typeHomes.some(folder => typeof folder !== 'string' || !folder.endsWith('/')))
    throw new Error("stowline: typeHomes lists folders ending in /, such as ['src/stores/']");
  if (Object.entries(config.aliases).some(([alias, target]) => typeof target !== 'string' || !alias.endsWith('/') || !target.endsWith('/')))
    throw new Error("stowline: aliases map a prefix ending in / to a repository prefix ending in /, such as { 'components/': 'src/components/' }");
  if (config.extensions.some(extension => !/^\.[a-z]+$/.test(extension))) throw new Error('stowline: extensions look like .ts, .tsx or .vue');
  if (config.routes) {
    const { target, calls, wordPattern } = config.routes as { target: unknown; calls: unknown; wordPattern?: unknown };
    if (wordPattern !== undefined && typeof wordPattern !== 'string') throw new Error('stowline: routes.wordPattern is a regular expression string');
    if (typeof wordPattern === 'string') new RegExp(wordPattern);
    const entries = typeof calls === 'object' && calls !== null && !Array.isArray(calls) ? Object.values(calls) : [];
    if (typeof target !== 'string' || entries.length === 0 || entries.some(position => !Number.isInteger(position) || (position as number) < 0))
      throw new Error('stowline: routes needs a target and calls mapping each route function to its path argument position, such as { apiMethod: 1 }');
  }
  return config;
}
