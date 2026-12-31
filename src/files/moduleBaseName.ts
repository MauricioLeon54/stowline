import path from 'node:path';

import { PLATFORM_SUFFIXES } from 'src/constants/PLATFORM_SUFFIXES';

/** The name a file is imported by: without its extension and platform suffix (`src/useInstall.web.ts` → `useInstall`). */
export function moduleBaseName(file: string): string {
  const base = path.posix.basename(file).replace(/\.[a-z]+$/, '');
  const platform = PLATFORM_SUFFIXES.find(suffix => base.endsWith(suffix));
  return platform ? base.slice(0, -platform.length) : base;
}
