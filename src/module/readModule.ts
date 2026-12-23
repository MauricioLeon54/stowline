import { collectDynamicImports } from 'src/module/collectDynamicImports';
import type { ExportedName } from 'src/types/ExportedName';
import type { ModuleShape } from 'src/types/ModuleShape';
import ts from 'typescript';

export function readModule(file: string, text: string): ModuleShape {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const exports: Array<ExportedName> = [];
  const imports: Array<string> = [];
  let isBarrel = false;
  let hasDefault = false;
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) imports.push(statement.moduleSpecifier.text);
    if (ts.isExportDeclaration(statement)) {
      isBarrel = true;
      if (statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) imports.push(statement.moduleSpecifier.text);
      continue;
    }
    const modifiers = ts.canHaveModifiers(statement) ? (ts.getModifiers(statement) ?? []) : [];
    if (ts.isExportAssignment(statement) || modifiers.some(({ kind }) => kind === ts.SyntaxKind.DefaultKeyword)) {
      hasDefault = true;
      continue;
    }
    if (!modifiers.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) exports.push({ name: statement.name.text, isType: true, text: statement.getText(source) });
    else if (ts.isVariableStatement(statement))
      for (const declaration of statement.declarationList.declarations)
        exports.push({ name: declaration.name.getText(source), isType: false, isConstObject: isConstObject(declaration, source), isFunction: isFunctionValue(declaration) });
    else if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isEnumDeclaration(statement)) {
      const name = statement.name?.text ?? '(anonymous)';
      // Overload signatures and their implementation are one export.
      if (!exports.some(exported => exported.name === name && !exported.isType)) exports.push({ name, isType: false, isFunction: ts.isFunctionDeclaration(statement) });
    }
  }
  collectDynamicImports(source, imports);
  return { exports, isBarrel, hasDefault, imports, source };
}

function isFunctionValue({ initializer }: ts.VariableDeclaration): boolean {
  return Boolean(initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)));
}

function isConstObject({ initializer }: ts.VariableDeclaration, source: ts.SourceFile): boolean {
  return Boolean(initializer && ts.isAsExpression(initializer) && initializer.type.getText(source) === 'const' && ts.isObjectLiteralExpression(initializer.expression));
}
