import ts from 'typescript';

/** Adds every `import('literal')` under the node to the list. */
export function collectDynamicImports(node: ts.Node, imports: Array<string>): void {
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) imports.push(node.arguments[0].text);
  ts.forEachChild(node, child => {
    collectDynamicImports(child, imports);
  });
}
