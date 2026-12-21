# stowline

Ratcheted code-structure checks for TypeScript repositories. Stowage puts every crate in its place so the load never shifts; stowline does the same for the files of every repository:

- **One function per file, named after it**: a file that exports code exports a name equal to the file name (`createSale.ts` → `createSale`), with at most 5 exported functions or constants.
- **Types beside the code, in a `types/` folder**, or a types-only file named after its main type. A code file exports only types about its own subject.
- **Constants objects (`as const`) in a `constants/` folder**: `constants/ActivationStatus.ts` holds `ActivationStatuses` and the `ActivationStatus` type.
- **Persistence mappers in `mapper/`**: `<Entity>Doc`, `mapDocTo<Entity>` and `map<Entity>ToDoc` live in the collection's `mapper/` folder.
- **Layer boundaries**: the import directions you configure (for example `src/api` never imports `src/db`).
- **Alias imports only**: `src/…` (or any non-relative specifier), never `./` or `../`.
- **No known misspellings** in exported names.

Legacy violations are frozen in a baseline that may only shrink, so stowline can be adopted by a large codebase on day one: every new or newly broken file fails, old files are fixed over time.

## Use

```sh
pnpm add -D stowline
```

`stowline.config.mjs` at the repository root (every key is optional):

```js
/** @type {Partial<import('stowline').StowlineConfig>} */
export default {
  include: ['src/'], // path prefixes to check; default: the whole repository
  dbFolder: 'src/db/', // enables the mapper-folder rule
  layers: [
    { target: 'src/api/', forbid: ['src/db/'], message: 'API handlers go through business functions.' },
    { target: 'src/business/', forbid: ['src/api/'] },
    { target: 'src/db/', forbid: ['src/api/', 'src/business/'] },
  ],
  docs: 'AGENTS.md › Code structure', // printed when the check fails
};
```

Other keys: `exclude` (regular expressions of paths to skip), `baseline` (default `stowline-baseline.json`), `maxValueExports` (default 5), `allowUnrelatedTypes` (files allowed to group unrelated types, such as an ID registry), `misspellings` (extra regular expressions) and `rules` (`{ 'constant-folder': 'off' }`). Unknown keys and rule names fail, so a typo never turns a check off.

`layers[].forbid` lists import specifier prefixes; relative imports are resolved to repository paths first. Type-only and dynamic imports count.

## Commands

| Command                         | Does                                                                              |
| ------------------------------- | --------------------------------------------------------------------------------- |
| `stowline`                      | Fails on any violation missing from the baseline. Put it first in your lint step. |
| `stowline --update`             | Drops fixed entries from the baseline. Fails if there are new violations.         |
| `stowline --update --allow-new` | Adoption only: freezes every current violation as legacy.                         |
| `stowline --report`             | Lists every violation by rule.                                                    |
| `stowline --json`               | Every violation as JSON.                                                          |

Checked: tracked and untracked-but-not-ignored `.ts`/`.tsx` files, except `.d.ts`, tests (`.test.`, `.spec.`, `test/`, `tests/`, `__tests__/`, `e2e/`), `scripts/`, `dist/`, `android/`, `ios/` and `*.config.*`. Files with a default export, barrels (`export … from`), `index` files and Lambda entries (exporting `handler`) keep their shape. Any other file that must stay whole says why with `// stowline:exempt <reason>`; it still gets the layer, spelling and folder checks.

## Developing stowline

stowline follows its own rules: TypeScript in `src/`, one function per file, `src/…` imports (rewritten to relative `.js` paths in `dist/` by `tsc-alias`), and `pnpm lint` runs stowline on itself before ESLint and Prettier. `pnpm check` = typecheck, lint, tests; it also runs before `npm publish`. Run `pnpm build` before `npm publish`: npm validates the `bin` path before its own scripts run.

## License

MIT
