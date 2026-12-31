# stowline

Ratcheted code-structure checks for TypeScript repositories. Stowage puts every crate in its place so the load never shifts; stowline does the same for the files of every repository:

- **One function per file, named after it**: a file that exports code exports a name equal to the file name (`createSale.ts` → `createSale`), with at most 5 exported functions or constants.
- **Types beside the code, in a `types/` folder**, or a types-only file named after its main type. A code file exports only types about its own subject.
- **Constants objects (`as const`) in a `constants/` folder**: `constants/ActivationStatus.ts` holds `ActivationStatuses` and the `ActivationStatus` type.
- **Persistence mappers in `mapper/`**: `<Entity>Doc`, `mapDocTo<Entity>` and `map<Entity>ToDoc` live in the collection's `mapper/` folder.
- **Layer boundaries**: the import directions you configure (for example `src/api` never imports `src/db`).
- **Alias imports only**: `src/…` (or any non-relative specifier), never `./` or `../`.
- **No known misspellings** in exported names.
- **Route paths** (when `routes` is set): kebab-case, correctly spelled segments; an old path stays only as a `@deprecated <reason>` alias.
- **No stale exemptions**: a `stowline:exempt` marker on a file that breaks no rule it skips fails, so markers never outlive their reason.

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

Other keys:

- `exclude`: regular expressions of paths to skip.
- `aliases`: path aliases besides the repository path itself, prefix → repository prefix, such as `{ 'components/': 'src/components/', '@/': 'src/' }`. Layer checks resolve them, and `--fix` rewrites aliased imports keeping the alias.
- `extensions` (default `['.ts', '.tsx']`): add `'.vue'` to check the imports of `<script>` blocks (relative imports, layers, routes). A component's shape is not checked: it is named by its file and exported by default.
- `placements`: folders some files must live in, by file name: `{ files: '^[A-Z]\\w*Vm$', path: 'src/Api/types/', moveFrom: 'src/types/', message: '…' }` flags a view model outside `src/Api/types/` (`placement` rule). With `moveFrom`, `--fix` moves a misplaced file found there to `path`, keeping the rest of its path, and rewrites its importers.
- `constantFamilies` (default `[]`): folders, such as `['src/constants/']`, whose files may hold a family of related values (`SupportMeetingLimits.ts`: `SUPPORT_MEETING_DURATION_MINUTES`, `MAX_SUPPORT_MEETING_PROPOSED_TIMES`) instead of one export named like the file. Every value must share a subject word with the file name (`constant-family`), `maxValueExports` still applies, and functions are reported (`constant-function`): constants hold data, behavior goes to `utils/`.
- `exportNames`: export names allowed besides the file name in a folder. `{name}` is the file name, `{Name}` the same with a capital first letter: `{ path: 'src/stores/', pattern: 'use{Name}' }` accepts `useCartStore` from `cartStore.ts`.
- `routes`: where routes are declared and the position of the path argument of each route function, such as `{ target: 'src/api/', calls: { apiMethod: 1, get: 0, post: 0 } }`. Literal pieces of template paths are checked (`${url}/get-sale/:saleId`); `:params`, `*` and hyphens next to interpolations are allowed. `routes.wordPattern` (a regular expression string) sets what each hyphen-separated word may look like, `^[a-z0-9]+$` by default; `^([a-z0-9]+|[a-z][A-Za-z0-9]*Ids?)$` also accepts field names (`get-products-by-productIds`). A route registered right after a `@deprecated <reason>` comment is skipped: keep the old path as an alias of the new one until its clients are gone.
- `typeHomes` (default `[]`): folders, such as `['src/Api/routes/', 'src/stores/']`, whose code files hold several endpoints or actions together with the request and response types of each. `mixed-types` is not reported there; types files still get `unrelated-types`.
- `baseline` (default `stowline-baseline.json`), `maxValueExports` (default 5), `allowUnrelatedTypes` (files allowed to group unrelated types, such as an ID registry), `misspellings` (extra regular expressions, for exported names and route segments) and `rules` (`{ 'constant-folder': 'off' }`).
- `strict` (default `false`): closes three gaps, at the cost of reporting more. A local `export { a, b }` list counts as the exports it names, instead of making the file a barrel. Layer checks also see `require('…')`, `import x = require('…')` and `import('…').Type`, and in a monorepo they apply `src/db/` to the app of the rule's `target`, so `../db/x` and an aliased path are caught too. The baseline freezes each forbidden layer separately (`layer-imports:src/db/ <file>`), so a legacy file cannot start importing a second one. After turning it on, review `stowline --report`, then run `stowline --update --allow-new` once.

Unknown keys and rule names fail, so a typo never turns a check off.

`layers[].forbid` lists import specifier prefixes; relative imports are resolved to repository paths first. Type-only and dynamic imports count; `strict` adds the rest.

## Commands

| Command                         | Does                                                                                                                                                                                                                                                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stowline`                      | Fails on any violation missing from the baseline. Put it first in your lint step.                                                                                                                                                                                                                                |
| `stowline --update`             | Drops fixed entries from the baseline. Fails if there are new violations.                                                                                                                                                                                                                                        |
| `stowline --update --allow-new` | Adoption only: freezes every current violation as legacy.                                                                                                                                                                                                                                                        |
| `stowline --report [--all]`     | Lists violations by rule, 40 per rule unless `--all`.                                                                                                                                                                                                                                                            |
| `stowline --json`               | Every violation as JSON.                                                                                                                                                                                                                                                                                         |
| `stowline --fix [--dry-run]`    | Renames each single-export file breaking `file-name` after its export, rewrites every import of it (alias, relative, `.js`, in `.ts`/`.js`/`.vue` files, tests and scripts included) and moves its baseline entries. Files that need a split, a misspelled export or a name already taken are listed as skipped. |

`--path <prefix>` limits `--report`, `--json` and `--fix` to the files under a path, and `--rule <name>` limits `--report` and `--json` to one rule, so a cleanup can go folder by folder. After `--fix`, run your type check and `stowline --update`.

In a monorepo, `--fix` rewrites `src/…` imports inside the package (the folder with a `package.json`) that owns the renamed file; imports through a package name need an `aliases` entry, such as `{ '@acme/shared/': 'packages/shared/src/' }`. It never renames a file that a config names by path (`handler: src/api.run`, from the repository root or the config's own folder) or one with platform variants (`useInstall.web.ts`).

Platform variants (`.web`, `.native`, `.ios`, `.android`) are named without their suffix: `useInstall.web.ts` exports `useInstall`.

Checked: tracked and untracked-but-not-ignored files with the configured extensions, except `.d.ts`, tests (`.test.`, `.spec.`, `test/`, `tests/`, `__tests__/`, `e2e/`), `scripts/`, `dist/`, `android/`, `ios/` and `*.config.*`. Files with a default export, barrels (`export … from`), `index` files and Lambda entries (exporting `handler`) keep their shape. Any other file that must stay whole says why with a comment that starts with the marker, `// stowline:exempt <reason>`; it still gets the layer, spelling and folder checks.

## Developing stowline

stowline follows its own rules: TypeScript in `src/`, one function per file, `src/…` imports (rewritten to relative `.js` paths in `dist/` by `tsc-alias`), and `pnpm lint` runs stowline on itself before ESLint and Prettier. `pnpm check` = typecheck, lint, tests; it also runs before `npm publish`. Run `pnpm build` before `npm publish`: npm validates the `bin` path before its own scripts run.

## License

MIT
