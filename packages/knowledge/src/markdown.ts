// Splitting a knowledge file into header and body, and reading its `## ` headings.

/** Result of splitting a file at its `---` header fences. `header` is null when there is none. */
export interface SplitFile {
  header: string | null;
  body: string;
}

/**
 * Split a file into its YAML header and Markdown body. The header must open on the first line
 * with `---` and close with a line that is exactly `---`. A UTF-8 BOM and CRLF line endings are
 * accepted.
 */
export function splitFrontmatter(text: string): SplitFile {
  const src = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const lines = src.split(/\r?\n/);
  if (lines[0]?.trimEnd() !== '---') return { header: null, body: src };
  const close = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---');
  if (close === -1) return { header: null, body: src };
  return {
    header: lines.slice(1, close).join('\n'),
    body: lines.slice(close + 1).join('\n'),
  };
}

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const H2 = /^ {0,3}## +(.*?)(?: +#+)? *$/;

/**
 * Text of each level-2 ATX heading (`## Heading`), in order. Lines inside fenced code blocks
 * (``` or ~~~) are ignored. A fence closes only on the same character, at least as long.
 */
export function h2Sections(body: string): string[] {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of body.split(/\r?\n/)) {
    const f = FENCE.exec(line);
    if (fence !== null) {
      const marker = f?.[1];
      if (
        marker &&
        marker[0] === fence[0] &&
        marker.length >= fence.length &&
        line.trim() === marker
      ) {
        fence = null;
      }
      continue;
    }
    if (f?.[1]) {
      fence = f[1];
      continue;
    }
    const h = H2.exec(line);
    if (h) out.push((h[1] ?? '').trim());
  }
  return out;
}
