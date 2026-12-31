import ts from 'typescript';

/** Adds every `import('literal')` under the node to the list; with `isStrict`, also `require('literal')`, `import x = require('literal')` and `import('literal').Type`. */
export function collectNestedImports(node: ts.Node, imports: Array<string>, isStrict: boolean): void {
  const specifier = specifierOf(node, isStrict);
  if (specifier && ts.isStringLiteral(specifier)) imports.push(specifier.text);
  ts.forEachChild(node, child => {
    collectNestedImports(child, imports, isStrict);
  });
}

function specifierOf(node: ts.Node, isStrict: boolean): ts.Node | undefined {
  if (ts.isCallExpression(node)) {
    const isRequire = isStrict && ts.isIdentifier(node.expression) && node.expression.text === 'require';
    return node.expression.kind === ts.SyntaxKind.ImportKeyword || isRequire ? node.arguments[0] : undefined;
  }
  if (!isStrict) return undefined;
  if (ts.isExternalModuleReference(node)) return node.expression;
  return ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) ? node.argument.literal : undefined;
}
