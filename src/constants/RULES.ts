/** One line per rule, printed next to each violation. */
export const RULES = {
  'file-name': 'a file exporting code must export a name equal to the file name',
  'type-file-name': 'a types-only file outside a types/ folder must export a type named like the file',
  'value-exports': 'too many exported functions/constants in one file',
  'mixed-types': 'a code file exports types unrelated to its name; move them to their own file',
  'unrelated-types': 'a types file groups types about different subjects; split it by subject',
  'spelling': 'identifier contains a known misspelling',
  'db-mapper-folder': "a db Doc type or map…Doc function must live in the collection's mapper/ folder",
  'constant-family': 'a constants file holds values about its own subject; move the unrelated ones to their own file',
  'constant-function': 'a constants file holds data, not behavior; move the function to a utils/ file',
  'constant-folder': 'a constants object (`as const`) must live in a constants/ folder',
  'placement': 'a file with this kind of name must live in its configured folder',
  'layer-imports': 'a file imports a layer it must not depend on',
  'relative-imports': 'import through the path alias (`src/…`), never a relative path (`./`, `../`)',
  'route-path': 'route path segments are kebab-case and correctly spelled; keep an old path only as a `@deprecated` alias',
  'stale-exempt': 'the file is marked `stowline:exempt` but breaks no rule the marker skips; remove the marker',
} as const;
