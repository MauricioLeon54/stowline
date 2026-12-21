import type { StowlineConfig } from 'src/types/StowlineConfig';

export const defaultConfig: StowlineConfig = {
  include: [''],
  exclude: [],
  baseline: 'stowline-baseline.json',
  maxValueExports: 5,
  dbFolder: undefined,
  layers: [],
  allowUnrelatedTypes: [],
  misspellings: [],
  rules: {},
  docs: 'the stowline README',
};
