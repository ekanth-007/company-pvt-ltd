/**
 * Standardized TanStack Query key factories.
 * Features extend or compose keys from this convention so cache invalidation stays predictable.
 */
export const queryKeys = {
  auth: {
    all: ['auth'],
    session: () => [...queryKeys.auth.all, 'session'],
  },
  feature: (domain) => ({
    all: [domain],
    lists: () => [domain, 'list'],
    list: (filters = {}) => [domain, 'list', filters],
    details: () => [domain, 'detail'],
    detail: (id) => [domain, 'detail', id],
  }),
};
