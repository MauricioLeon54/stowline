export type RoutePath = {
  /** The literal pieces of the path; `${url}/get-sale/${id}` gives `/get-sale/`. */
  parts: Array<string>;
  /** Declared after a `@deprecated <reason>` comment: an old path kept for clients that still call it. */
  isDeprecated: boolean;
};
