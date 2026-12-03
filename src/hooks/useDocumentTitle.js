import * as React from 'react';

/**
 * Update the browser document title for route-level accessibility and SEO.
 * @param {string} title
 */
export function useDocumentTitle(title) {
  React.useEffect(() => {
    if (!title) return;
    document.title = `${title} | Friendship`;
  }, [title]);
}
