import "server-only";
import katex from "katex";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]!);

/**
 * Text with inline maths -> safe HTML. Plain text is escaped; each $...$ part
 * is typeset by KaTeX on the server (no maths JavaScript reaches the browser).
 * `trust: false` stops \href / \includegraphics etc. A bad formula is shown as
 * its source in red instead of breaking the page.
 */
export function renderMathText(src: string): string {
  return src
    .split(/(\$[^$]+\$)/g)
    .map((part) => {
      if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
        return katex.renderToString(part.slice(1, -1), {
          throwOnError: false,
          trust: false,
          strict: "ignore",
          output: "htmlAndMathml",
        });
      }
      return escapeHtml(part);
    })
    .join("");
}
