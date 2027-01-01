import { marked } from 'marked';

marked.setOptions({
  gfm: true,
  breaks: true,
});

const DANGEROUS_TAGS = /<\/?(?:script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|base)[^>]*>/gi;
const EVENT_HANDLERS = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_URLS = /(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript|data:text\/html)[^'"]*\2/gi;

/**
 * Edge-safe and browser-safe Markdown-to-HTML renderer with strict XSS sanitization.
 */
export function renderSafeMarkdown(md: string): string {
  if (!md || !md.trim()) return '';
  const rawHtml = marked.parse(md, { async: false });
  const html = typeof rawHtml === 'string' ? rawHtml : '';
  return html
    .replace(DANGEROUS_TAGS, '')
    .replace(EVENT_HANDLERS, '')
    .replace(DANGEROUS_URLS, '$1="#"');
}
