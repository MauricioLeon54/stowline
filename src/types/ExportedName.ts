export type ExportedName = {
  name: string;
  isType: boolean;
  /** An exported `{…} as const` object. */
  isConstObject?: boolean;
  /** A function: a function declaration, or a const holding an arrow function or function expression. */
  isFunction?: boolean;
  /** Declaration text of a type, used to relate types to each other. */
  text?: string;
};
