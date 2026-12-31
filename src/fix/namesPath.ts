import path from 'node:path';

/**
 * Whether a config file's text names a source file by path, from the repository root or from the config file's own
 * folder (`handler: src/queueConsumer.run` in apps/server/serverless.yml). `file` has no extension.
 */
export function namesPath(config: { file: string; text: string }, file: string): boolean {
  const folder = path.posix.dirname(config.file);
  const local = folder !== '.' && file.startsWith(`${folder}/`) ? file.slice(folder.length + 1) : undefined;
  return [file, local].some(mention => mention?.includes('/') && new RegExp(`(^|[^\\w/])${mention.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w/])`).test(config.text));
}
