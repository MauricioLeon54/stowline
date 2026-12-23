/** The code of every `<script>` block of a Vue single-file component, one after another. */
export function extractVueScript(text: string): string {
  return [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(([, code]) => code ?? '').join('\n');
}
