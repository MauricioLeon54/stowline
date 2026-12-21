import type { KeelsonConfig } from 'src/types/KeelsonConfig';

export const defaultConfig: KeelsonConfig = {
  include: [''],
  exclude: [],
  baseline: 'keelson-baseline.json',
  maxValueExports: 5,
  dbFolder: undefined,
  layers: [],
  allowUnrelatedTypes: [],
  misspellings: [],
  rules: {},
  docs: 'the keelson README',
};
