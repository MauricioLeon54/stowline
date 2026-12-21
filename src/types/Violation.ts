import type { RuleName } from 'src/types/RuleName';

/** A rule and its detail (the offending name, count or import). */
export type Violation = [RuleName, string];
