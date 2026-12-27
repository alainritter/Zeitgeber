/** Text für den Einbau in HTML/SVG-Zeichenketten maskieren. */
export const escapeHtml = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  );
