import { GENERIC_WORDS } from 'src/constants/GENERIC_WORDS';

/** The lowercase subject words of a camelCase, PascalCase or CONSTANT_CASE name (SUPPORT_MEETING_DURATION_MINUTES → support, meeting, duration, minutes). */
export function nameWords(name: string): Array<string> {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[\s_]+/)
    .filter(word => word.length > 2 && !GENERIC_WORDS.has(word));
}
