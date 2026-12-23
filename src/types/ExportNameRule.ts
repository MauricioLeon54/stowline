export type ExportNameRule = {
  /** Repository path prefix of the files the pattern applies to, such as `src/stores/`. */
  path: string;
  /** The export name such files may use besides the file name: `{name}` is the file name, `{Name}` the same with a capital first letter (`use{Name}` → `useCartStore` for `cartStore.ts`). */
  pattern: string;
};
