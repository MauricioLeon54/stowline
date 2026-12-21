// @ts-check
import ts from 'typescript';

/**
 * @typedef {object} ExportedName
 * @property {string} name
 * @property {boolean} isType
 * @property {boolean} [isConstObject] An exported `{…} as const` object.
 * @property {string} [text] Declaration text of a type, used to relate types to each other.
 */

/**
 * @typedef {object} ModuleShape
 * @property {Array<ExportedName>} exports
 * @property {boolean} isBarrel The file re-exports (`export … from`).
 * @property {boolean} hasDefault
 * @property {Array<string>} imports Every static and literal dynamic import specifier.
 */

/**
 * @param {string} file
 * @param {string} text
 * @returns {ModuleShape}
 */
export function readModule(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  /** @type {Array<ExportedName>} */
  const exports = [];
  /** @type {Array<string>} */
  const imports = [];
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
    if (ts.isExportAssignment(statement) || modifiers.some(m => m.kind === ts.SyntaxKind.DefaultKeyword)) {
      hasDefault = true;
      continue;
    }
    if (!modifiers.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) exports.push({ name: statement.name.text, isType: true, text: statement.getText(source) });
    else if (ts.isVariableStatement(statement))
      for (const declaration of statement.declarationList.declarations)
        exports.push({
          name: declaration.name.getText(source),
          isType: false,
          isConstObject: Boolean(
            declaration.initializer &&
            ts.isAsExpression(declaration.initializer) &&
            declaration.initializer.type.getText(source) === 'const' &&
            ts.isObjectLiteralExpression(declaration.initializer.expression)
          ),
        });
    else if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isEnumDeclaration(statement)) exports.push({ name: statement.name?.text ?? '(anonymous)', isType: false });
  }
  collectDynamicImports(source, imports);
  return { exports, isBarrel, hasDefault, imports };
}

/**
 * @param {ts.Node} node
 * @param {Array<string>} imports
 */
function collectDynamicImports(node, imports) {
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) imports.push(node.arguments[0].text);
  ts.forEachChild(node, child => collectDynamicImports(child, imports));
}
