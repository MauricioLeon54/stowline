/** Files that may name a source file by path without importing it (Lambda handlers in serverless.yml, scripts): `--fix` never renames a file they mention. */
export const CONFIG_REFERENCE_EXTENSIONS: Array<string> = ['.yml', '.yaml', '.json', '.jsonc', '.toml', '.html', '.sh', '.xml', '.plist', '.gradle', '.properties'];
