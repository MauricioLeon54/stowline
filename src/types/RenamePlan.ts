import type { FileRename } from 'src/types/FileRename';

export type RenamePlan = {
  renames: Array<FileRename>;
  /** One line per file `--fix` cannot rename, with the reason. */
  skipped: Array<string>;
};
