import type { StowlineConfig } from 'src/types/StowlineConfig';

export const defaultConfig: StowlineConfig = {
  include: [''],
  exclude: [],
  extensions: ['.ts', '.tsx'],
  aliases: {},
  baseline: 'stowline-baseline.json',
  maxValueExports: 5,
  dbFolder: undefined,
  layers: [],
  exportNames: [],
  placements: [],
  constantFamilies: [],
  routes: undefined,
  typeHomes: [],
  allowUnrelatedTypes: [],
  misspellings: [],
  rules: {},
  strict: false,
  docs: 'the stowline README',
};
