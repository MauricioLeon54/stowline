export type RouteRule = {
  /** Repository path prefix of the files that declare routes, such as `src/api/`. */
  target: string;
  /**
   * Route functions and the position of their path argument: `{ apiMethod: 1, get: 0, post: 0 }` reads
   * `apiMethod('post', \`${url}/create-sale\`, …)` and `app.get('/webhooks/stripe', …)`. A literal without a `/` is not a path.
   */
  calls: Record<string, number>;
  /**
   * Regular expression (as a string) each hyphen-separated word of a segment must match; default `^[a-z0-9]+$`.
   * `^([a-z0-9]+|[a-z][A-Za-z0-9]*Ids?)$` also accepts field names such as `get-products-by-productIds`.
   */
  wordPattern?: string;
};
