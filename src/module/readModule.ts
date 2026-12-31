import { collectNestedImports } from 'src/module/collectNestedImports';
import { describeDeclaration } from 'src/module/describeDeclaration';
import type { ExportedName } from 'src/types/ExportedName';
import type { ModuleShape } from 'src/types/ModuleShape';
import ts from 'typescript';

/** What a file exports and imports. `isStrict` reads a local `export { … }` list as the exports it names, and every kind of import. */
export function readModule(file: string, text: string, isStrict = false): ModuleShape {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const exports: Array<ExportedName> = [];
  const imports: Array<string> = [];
  let isBarrel = false;
  let hasDefault = false;
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) imports.push(statement.moduleSpecifier.text);
    if (ts.isExportDeclaration(statement)) {
      const listed = isStrict ? readLocalExports(statement, source) : undefined;
      if (!listed) isBarrel = true;
      else {
        if (listed.some(({ name }) => name === 'default')) hasDefault = true;
        exports.push(...listed);
      }
      if (statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) imports.push(statement.moduleSpecifier.text);
      continue;
    }
    const modifiers = ts.canHaveModifiers(statement) ? (ts.getModifiers(statement) ?? []) : [];
    if (ts.isExportAssignment(statement) || modifiers.some(({ kind }) => kind === ts.SyntaxKind.DefaultKeyword)) {
      hasDefault = true;
      continue;
    }
    if (!modifiers.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)) continue;
    // Overload signatures and their implementation are one export.
    for (const described of describeDeclaration(statement, source))
      if (described.isType || ts.isVariableStatement(statement) || !exports.some(({ name, isType }) => name === described.name && !isType)) exports.push(described);
  }
  collectNestedImports(source, imports, isStrict);
  return { exports, isBarrel, hasDefault, imports, source };
}

/** The declarations a local `export { a, b as c }` names, or `undefined` for a re-export: from a module, or of an imported name. */
function readLocalExports({ moduleSpecifier, exportClause }: ts.ExportDeclaration, source: ts.SourceFile): Array<ExportedName> | undefined {
  if (moduleSpecifier || !exportClause || !ts.isNamedExports(exportClause)) return undefined;
  const declared = source.statements.flatMap(statement => describeDeclaration(statement, source));
  const listed = exportClause.elements.map(({ name, propertyName }) => {
    const declaration = declared.find(candidate => candidate.name === (propertyName ?? name).text);
    return declaration && { ...declaration, name: name.text };
  });
  return listed.every(entry => entry !== undefined) ? listed : undefined;
}
