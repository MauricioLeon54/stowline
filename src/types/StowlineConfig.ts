import type { ExportNameRule } from 'src/types/ExportNameRule';
import type { LayerRule } from 'src/types/LayerRule';
import type { PlacementRule } from 'src/types/PlacementRule';
import type { RouteRule } from 'src/types/RouteRule';
import type { RuleName } from 'src/types/RuleName';

export type StowlineConfig = {
  /** Repository path prefixes to check; `''` checks every tracked file. */
  include: Array<string>;
  /** Extra regular expressions (as strings) of paths to skip. */
  exclude: Array<string>;
  /** File extensions to check. `.vue` checks the imports of `<script>` blocks (relative imports, layers). */
  extensions: Array<string>;
  /** Path aliases besides the repository path itself, prefix → repository prefix (`{ 'components/': 'src/components/' }`): layers and `--fix` resolve them. */
  aliases: Record<string, string>;
  /** Path of the baseline file, relative to the repository root. */
  baseline: string;
  /** Most exported functions/constants allowed in one file. */
  maxValueExports: number;
  /** Repository path prefix of the persistence layer (`src/db/`); enables `db-mapper-folder`. */
  dbFolder: string | undefined;
  /** Import boundaries checked by `layer-imports`. */
  layers: Array<LayerRule>;
  /**
   * Folders (path prefixes, such as `src/constants/`) whose files may hold a family of related values (SupportMeetingLimits.ts: SUPPORT_MEETING_DURATION_MINUTES,
   * MAX_SUPPORT_MEETING_PROPOSED_TIMES, …): every value must share a subject word with the file name, `maxValueExports` still
   * applies, and functions are reported by `constant-function`.
   */
  constantFamilies: Array<string>;
  /** Folders some files must live in, by file name (view models under the API layer, for example). */
  placements: Array<PlacementRule>;
  /** Export names allowed besides the file name in some folders (Pinia stores: `cartStore.ts` → `useCartStore`). */
  exportNames: Array<ExportNameRule>;
  /** Where routes are declared; enables `route-path`. */
  routes: RouteRule | undefined;
  /**
   * Folders (path prefixes ending in /) whose code files hold several endpoints or actions together with the request and response
   * types of each (an API route registry, a Pinia store): `mixed-types` is not reported there.
   */
  typeHomes: Array<string>;
  /** Files allowed to group unrelated types (an ID registry, for example). */
  allowUnrelatedTypes: Array<string>;
  /** Extra misspellings (regular expressions) rejected in exported names and route paths. */
  misspellings: Array<string>;
  /** Rules turned off for this repository. */
  rules: Partial<Record<RuleName, 'off'>>;
  /**
   * Closes three gaps at the cost of reporting more: a local `export { … }` list counts as the exports it names, layers also
   * see `require()`, import types and same-app paths in a monorepo, and the baseline freezes each forbidden layer separately.
   */
  strict: boolean;
  /** Where the rules are explained, printed when a check fails. */
  docs: string;
};
