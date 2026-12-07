import * as React from 'react';

function upsertMetaTag(attributeName, attributeValue, content) {
  if (typeof document === 'undefined' || !content) return;

  const selector = `meta[${attributeName}="${attributeValue}"]`;
  let meta = document.head.querySelector(selector);

  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attributeName, attributeValue);
    document.head.appendChild(meta);
  }

  meta.setAttribute('content', content);
}

/**
 * Lightweight head metadata helper for public website routes.
 * Sets document.title (`<Title> | Friendship`), meta description, and Open Graph tags.
 */
export function SeoHead({ title, description, ogType = 'website' }) {
  React.useEffect(() => {
    const fullTitle = title
      ? `${title} | Friendship`
      : 'Friendship — Building Strong Connections Through Technology';

    document.title = fullTitle;

    if (description) {
      upsertMetaTag('name', 'description', description);
      upsertMetaTag('property', 'og:description', description);
      upsertMetaTag('name', 'twitter:description', description);
    }

    upsertMetaTag('property', 'og:title', fullTitle);
    upsertMetaTag('property', 'og:type', ogType);
    upsertMetaTag('name', 'twitter:card', 'summary');
    upsertMetaTag('name', 'twitter:title', fullTitle);
  }, [title, description, ogType]);

  return null;
}
