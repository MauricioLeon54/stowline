/** Paths never checked: declarations, tests, scripts, native shells, build output and config files. */
export const DEFAULT_EXCLUDE: Array<RegExp> = [/\.d\.ts$/, /(\.test\.|\.spec\.)/, /(^|\/)(test|tests|__tests__|e2e|scripts|android|ios|node_modules|dist)\//, /\.config\./];
