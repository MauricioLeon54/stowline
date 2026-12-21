// @ts-check

// Words that say what a name does, not what it is about; they never make two names related.
const GENERIC_WORDS = new Set(
  (
    'api request response vm type types get filter create update list record save check result results total totals delete my change start verify read open reserve release ' +
    'confirm import export item items own set reverse install assign unlink approve status state build find run send is has can map to with by for of and'
  ).split(' ')
);

/** @param {string} name */
const subjectWords = name =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(' ')
    .filter(word => word.length > 2 && !GENERIC_WORDS.has(word))
    .map(word => word.replace(/(ies|y|es|s)$/, ''));

/**
 * Types that share no subject word with the file name and are not declared next to / used by a related type.
 * @param {string} base File name without extension.
 * @param {Array<import('./readModule.mjs').ExportedName>} types
 */
export function unrelatedTypes(base, types) {
  const fileWords = new Set(subjectWords(base));
  const related = new Set(types.filter(({ name }) => name === base || subjectWords(name).some(word => fileWords.has(word))).map(({ name }) => name));
  /** @param {string | undefined} text @param {string} name */
  const mentions = (text, name) => new RegExp(`\\b${name}\\b`).test(text ?? '');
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
