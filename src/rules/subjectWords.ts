import { GENERIC_WORDS } from 'src/constants/GENERIC_WORDS';

/** The words of a camelCase name that say what it is about, singular. */
export function subjectWords(name: string): Array<string> {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(' ')
    .filter(word => word.length > 2 && !GENERIC_WORDS.has(word))
    .map(word => word.replace(/(ies|y|es|s)$/, ''));
}
