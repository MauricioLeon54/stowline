import fs from 'node:fs';
import path from 'node:path';

import { PLATFORM_SUFFIXES } from 'src/constants/PLATFORM_SUFFIXES';
import { moduleBaseName } from 'src/files/moduleBaseName';

/** Whether the file is, or has beside it, a platform variant: they share one import path, so renaming only one breaks it. */
export function hasPlatformVariants(root: string, file: string): boolean {
  const module = path.posix.join(path.posix.dirname(file), moduleBaseName(file));
  return PLATFORM_SUFFIXES.some(suffix => ['.ts', '.tsx'].some(extension => fs.existsSync(path.join(root, `${module}${suffix}${extension}`))));
}
