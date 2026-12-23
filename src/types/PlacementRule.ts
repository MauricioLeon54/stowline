export type PlacementRule = {
  /** Regular expression (as a string) matched against the file name without extension, such as `^[A-Z]\\w*Vm$`. */
  files: string;
  /** Repository path prefix such files must live under, such as `src/Api/types/`. */
  path: string;
  /** Optional: `--fix` moves a misplaced file found under this prefix to `path`, keeping the rest of its path (`src/types/admin/UserVm.ts` → `src/Api/types/admin/UserVm.ts`). */
  moveFrom?: string;
  /** Why such files live there, printed with the violation. */
  message?: string;
};
