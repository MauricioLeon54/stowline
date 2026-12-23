/** Whether two lowercase words are the same word, singular or plural (role/roles, status/statuses, category/categories). */
export function isSameWord(first: string, second: string): boolean {
  const forms = (word: string) => [word, `${word}s`, `${word}es`, `${word.replace(/y$/, '')}ies`];
  return forms(first).includes(second) || forms(second).includes(first);
}
