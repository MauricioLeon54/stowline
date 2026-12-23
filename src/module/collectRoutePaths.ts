import type { RoutePath } from 'src/types/RoutePath';
import ts from 'typescript';

/** Paths passed to the configured route functions, and `base + '/segment'` concatenations. */
export function collectRoutePaths(source: ts.SourceFile, calls: Record<string, number>): Array<RoutePath> {
  const paths: Array<RoutePath> = [];
  const visit = (node: ts.Node) => {
    const pathArgument = ts.isCallExpression(node) ? calls[calleeName(node.expression)] : undefined;
    if (ts.isCallExpression(node) && pathArgument !== undefined) {
      const parts = literalParts(node.arguments[pathArgument]);
      if (parts.join('').includes('/')) paths.push({ parts, isDeprecated: isDeprecated(node, source) });
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken && ts.isStringLiteralLike(node.right) && node.right.text.startsWith('/'))
      paths.push({ parts: [node.right.text], isDeprecated: isDeprecated(node, source) });
    ts.forEachChild(node, visit);
  };
  visit(source);
  return paths;
}

function calleeName(expression: ts.Expression): string {
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text;
  return '';
}

function literalParts(argument: ts.Expression | undefined): Array<string> {
  if (!argument) return [];
  if (ts.isStringLiteralLike(argument)) return [argument.text];
  if (ts.isTemplateExpression(argument)) return [argument.head.text, ...argument.templateSpans.map(({ literal }) => literal.text)].filter(Boolean);
  return [];
}

function isDeprecated(node: ts.Node, source: ts.SourceFile): boolean {
  let statement: ts.Node = node;
  while (!ts.isExpressionStatement(statement) && !ts.isVariableStatement(statement) && statement.parent !== source) statement = statement.parent;
  const comments = ts.getLeadingCommentRanges(source.text, statement.getFullStart()) ?? [];
  return comments.some(({ pos, end }) => /@deprecated\s+\S/.test(source.text.slice(pos, end)));
}
