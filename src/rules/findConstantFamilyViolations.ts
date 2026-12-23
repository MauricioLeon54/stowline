import { isSameWord } from 'src/rules/isSameWord';
import { nameWords } from 'src/rules/nameWords';
import type { ExportedName } from 'src/types/ExportedName';
import type { Violation } from 'src/types/Violation';

/**
 * For a file in a constants/ folder: functions (`constant-function`) and values sharing no subject word with the
 * file name (`constant-family`). A file passing both is a family named by its file, so `file-name` does not apply.
 */
export function findConstantFamilyViolations(base: string, values: Array<ExportedName>, allowedNames: Array<string>): Array<Violation> {
  const violations: Array<Violation> = [];
  const functions = values.filter(({ isFunction }) => isFunction);
  if (functions.length > 0) violations.push(['constant-function', functions.map(({ name }) => name).join(',')]);
  const fileWords = nameWords(base);
  const strangers = values.filter(({ name, isFunction }) => !isFunction && !allowedNames.includes(name) && !nameWords(name).some(word => fileWords.some(fileWord => isSameWord(word, fileWord))));
  if (strangers.length > 0) violations.push(['constant-family', strangers.map(({ name }) => name).join(',')]);
  return violations;
}
