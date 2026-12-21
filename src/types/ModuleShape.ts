import type { ExportedName } from 'src/types/ExportedName';

export type ModuleShape = {
  exports: Array<ExportedName>;
  /** The file re-exports (`export … from`). */
  isBarrel: boolean;
  hasDefault: boolean;
  /** Every static and literal dynamic import specifier. */
  imports: Array<string>;
};
