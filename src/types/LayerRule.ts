export type LayerRule = {
  /** Repository path prefix of the files the rule applies to, such as `src/api/`. */
  target: string;
  /** Import specifier prefixes those files must not import, such as `src/db/`. Relative imports are resolved to repository paths first. */
  forbid: Array<string>;
  /** Why the boundary exists, printed with the violation. */
  message?: string;
};
