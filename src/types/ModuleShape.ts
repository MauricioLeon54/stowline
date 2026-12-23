import type { ExportedName } from 'src/types/ExportedName';
import type ts from 'typescript';

export type ModuleShape = {
  exports: Array<ExportedName>;
  /** The file re-exports (`export … from`). */
  isBarrel: boolean;
  hasDefault: boolean;
  /** Every static and literal dynamic import specifier. */
  imports: Array<string>;
  source: ts.SourceFile;
};
