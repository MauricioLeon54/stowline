import fs from 'node:fs';
import path from 'node:path';

import { EXEMPT_MARKER } from 'src/constants/EXEMPT_MARKER';
import { MISSPELLINGS } from 'src/constants/MISSPELLINGS';
import { fileNameForExport } from 'src/fix/fileNameForExport';
import { findConfigReferences } from 'src/fix/findConfigReferences';
import { hasPlatformVariants } from 'src/fix/hasPlatformVariants';
import { namesPath } from 'src/fix/namesPath';
import { readModule } from 'src/module/readModule';
import { findViolations } from 'src/rules/findViolations';
import type { RenamePlan } from 'src/types/RenamePlan';
import type { StowlineConfig } from 'src/types/StowlineConfig';
import { editDistance } from 'src/utils/editDistance';
import { fromConstantCase } from 'src/utils/fromConstantCase';

/**
 * Files breaking `file-name` that export exactly one function or constant, renamed after it. Skipped, with the reason:
 * files exporting several values or a type named like the file (they need a split), a misspelled export or one a
 * typo away from the file name (one of them is wrong), a name already taken, and files a config file names by path.
 */
export function planFileRenames(root: string, files: Array<string>, config: StowlineConfig): RenamePlan {
  const plan: RenamePlan = { renames: [], skipped: [] };
  const taken = new Set<string>();
  const misspelling = new RegExp([...MISSPELLINGS, ...config.misspellings].join('|'), 'i');
  const configFiles = findConfigReferences(root);

  for (const file of files.filter(candidate => /\.(ts|tsx)$/.test(candidate))) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    if (EXEMPT_MARKER.test(text) || !findViolations(file, text, config).some(([rule]) => rule === 'file-name')) continue;

    if (hasPlatformVariants(root, file)) {
      plan.skipped.push(`${file}: has platform variants; rename them together, by hand`);
      continue;
    }
    const { exports } = readModule(file, text, config.strict);
    const values = exports.filter(({ isType }) => !isType);
    const [value] = values;
    const base = path.posix.basename(file).replace(/\.(ts|tsx)$/, '');
    if (!value || values.length > 1) {
      plan.skipped.push(`${file}: exports ${values.length} values (${values.map(({ name }) => name).join(', ')}); split it`);
      continue;
    }
    if (exports.some(({ name, isType }) => isType && name === base)) {
      plan.skipped.push(`${file}: its subject is the type ${base}; move ${value.name} to its own file`);
      continue;
    }
    if (misspelling.test(value.name)) {
      plan.skipped.push(`${file}: its export ${value.name} is misspelled; rename the export first`);
      continue;
    }
    // One edit per ten characters, at least one: apiStoreCashRegister vs apiStoreCahRegister, not renameMe vs renamed.
    // A file name with a known misspelling next to a correct export (getComission.ts → getCommission) is the one to fix.
    const distance = editDistance(base.toLowerCase(), value.name.toLowerCase());
    if (distance > 0 && distance <= Math.max(1, Math.floor(base.length / 10)) && !misspelling.test(base)) {
      plan.skipped.push(`${file}: ${value.name} is a typo away from the file name; fix whichever is misspelled by hand`);
      continue;
    }
    const reference = configFiles.find(configFile => namesPath(configFile, file.replace(/\.(ts|tsx)$/, '')));
    if (reference) {
      plan.skipped.push(`${file}: named by path in ${reference.file}; rename it there too, by hand`);
      continue;
    }
    // A constants file is named after its type, not its plural object: CommissionTypes → CommissionType.ts.
    // A constant-case export names the file in the file's own case: APP_VERSION → appVersion.ts or AppVersion.ts.
    const singularType = exports.find(({ name, isType }) => isType && [`${name}s`, `${name}es`, `${name.replace(/y$/, '')}ies`].includes(value.name));
    const to = path.posix.join(path.posix.dirname(file), `${singularType?.name ?? fromConstantCase(fileNameForExport(file, value.name, config), /^[A-Z]/.test(base))}${path.posix.extname(file)}`);
    const isCaseOnly = to.toLowerCase() === file.toLowerCase();
    if (taken.has(to.toLowerCase()) || (!isCaseOnly && fs.existsSync(path.join(root, to)))) {
      plan.skipped.push(`${file}: ${to} already exists`);
      continue;
    }
    taken.add(to.toLowerCase());
    plan.renames.push({ from: file, to });
  }
  return plan;
}
