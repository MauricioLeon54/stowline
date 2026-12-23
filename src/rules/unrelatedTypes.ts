import { isSameWord } from 'src/rules/isSameWord';
import { nameWords } from 'src/rules/nameWords';
import type { ExportedName } from 'src/types/ExportedName';

/** Types that share no subject word with the file name and are not declared next to / used by a related type. */
export function unrelatedTypes(base: string, types: Array<ExportedName>): Array<ExportedName> {
  const fileWords = nameWords(base);
  const sharesWord = (name: string) => nameWords(name).some(word => fileWords.some(fileWord => isSameWord(word, fileWord)));
  const related = new Set(types.filter(({ name }) => name === base || sharesWord(name)).map(({ name }) => name));
  const mentions = (text: string | undefined, name: string) => new RegExp(`\\b${name}\\b`).test(text ?? '');
  for (let grew = true; grew;) {
    grew = false;
    for (const type of types) {
      if (related.has(type.name)) continue;
      const usesRelated = [...related].some(name => mentions(type.text, name));
      const usedByRelated = types.some(other => related.has(other.name) && mentions(other.text, type.name));
      if (usesRelated || usedByRelated) {
        related.add(type.name);
        grew = true;
      }
    }
  }
  return types.filter(({ name }) => !related.has(name));
}
