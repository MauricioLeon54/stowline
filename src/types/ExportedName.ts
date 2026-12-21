export type ExportedName = {
  name: string;
  isType: boolean;
  /** An exported `{…} as const` object. */
  isConstObject?: boolean;
  /** Declaration text of a type, used to relate types to each other. */
  text?: string;
};
