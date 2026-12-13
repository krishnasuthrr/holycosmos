import DOMPurify from 'dompurify';
import { normalizeExternalUrl } from './apod.utils';

const ALLOWED_EXPLANATION_TAGS = [
  'strong',
  'b',
  'em',
  'i',
  'a',
  'br',
  'p',
  'span',
  'sub',
  'sup',
];

const ALLOWED_METADATA_TAGS = ['a', 'strong', 'b', 'em', 'i', 'br', 'span'];
const ALLOWED_ATTRS = ['href', 'title', 'target', 'rel'];

let hookRegistered = false;

function ensureLinkSanitizationHook(): void {
  if (hookRegistered) {
    return;
  }

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const rawHref = node.getAttribute('href') ?? undefined;
      const safeHref = normalizeExternalUrl(rawHref);

      if (safeHref) {
        node.setAttribute('href', safeHref);
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      } else {
        node.removeAttribute('href');
        node.removeAttribute('target');
        node.removeAttribute('rel');
      }
    }
  });

  hookRegistered = true;
}

function normalizeHtmlSpacing(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/<\/p>\s*<p>/gi, '<br /><br />')
    .replace(/^\s*<p[^>]*>/i, '')
    .replace(/<\/p>\s*$/i, '')
    .replace(/(?:<br\s*\/?>|\s)+$/gi, '')
    .replace(/^(?:<br\s*\/?>|\s)+/gi, '')
    .trim();
}

/**
 * Sanitizes and refines the NASA APOD explanation HTML for safe DOM rendering.
 */
export function sanitizeExplanationHtml(rawExplanation: string | undefined): string {
  if (!rawExplanation || !rawExplanation.trim()) {
    return '';
  }

  ensureLinkSanitizationHook();

  const cleaned = normalizeHtmlSpacing(rawExplanation).replace(
    /^\s*(?:<strong>|<b>)?\s*Explanation\s*:?\s*(?:<\/strong>|<\/b>)?\s*:?\s*/i,
    '',
  );

  return DOMPurify.sanitize(cleaned, {
    ALLOWED_TAGS: ALLOWED_EXPLANATION_TAGS,
    ALLOWED_ATTR: ALLOWED_ATTRS,
    ALLOW_DATA_ATTR: false,
  }).trim();
}

/**
 * Sanitizes and refines credit or copyright strings that may contain HTML markup or links.
 */
export function sanitizeMetadataHtml(rawMetadata: string | undefined): string {
  if (!rawMetadata || !rawMetadata.trim()) {
    return '';
  }

  ensureLinkSanitizationHook();

  const normalized = normalizeHtmlSpacing(rawMetadata).replace(/\n+/g, '<br />');

  return DOMPurify.sanitize(normalized, {
    ALLOWED_TAGS: ALLOWED_METADATA_TAGS,
    ALLOWED_ATTR: ALLOWED_ATTRS,
    ALLOW_DATA_ATTR: false,
  }).trim();
}

/**
 * Extracts normalized plain text from sanitized HTML for equality comparisons.
 */
export function extractPlainText(html: string): string {
  if (!html) {
    return '';
  }

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
