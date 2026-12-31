import type { ExportedName } from 'src/types/ExportedName';
import ts from 'typescript';

/** The names a top-level type, variable, function, class or enum statement declares. */
export function describeDeclaration(statement: ts.Statement, source: ts.SourceFile): Array<ExportedName> {
  if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) return [{ name: statement.name.text, isType: true, text: statement.getText(source) }];
  if (ts.isVariableStatement(statement))
    return statement.declarationList.declarations.map(declaration => ({
      name: declaration.name.getText(source),
      isType: false,
      isConstObject: isConstObject(declaration, source),
      isFunction: isFunctionValue(declaration),
    }));
  if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isEnumDeclaration(statement))
    return [{ name: statement.name?.text ?? '(anonymous)', isType: false, isFunction: ts.isFunctionDeclaration(statement) }];
  return [];
}

function isFunctionValue({ initializer }: ts.VariableDeclaration): boolean {
  return Boolean(initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)));
}

function isConstObject({ initializer }: ts.VariableDeclaration, source: ts.SourceFile): boolean {
  return Boolean(initializer && ts.isAsExpression(initializer) && initializer.type.getText(source) === 'const' && ts.isObjectLiteralExpression(initializer.expression));
}
