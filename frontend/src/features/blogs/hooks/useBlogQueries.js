import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminBlog,
  DEFAULT_BLOGS_PAGE_SIZE,
  deleteAdminBlog,
  fetchPublicBlogBySlug,
  fetchPublicBlogs,
  getPublicBlogsEndpoint,
  listAdminBlogs,
  updateAdminBlog,
  updateAdminBlogStatus,
} from '@/features/blogs/services/blogService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const BLOG_QUERY_KEYS = Object.freeze({
  admin: queryKeys.feature('admin-blogs'),
  publicList: ['public-blogs', 'list'],
  publicDetail: (slug) => ['public-blogs', 'detail', slug || ''],
});

export function usePublicBlogs(params = {}, options = {}) {
  const normalized = {
    category: params.category || 'All',
    search: params.search || '',
  };
  const hasPublicApi = Boolean(getPublicBlogsEndpoint());
  return useQuery({
    queryKey: [...BLOG_QUERY_KEYS.publicList, normalized],
    queryFn: () => fetchPublicBlogs(normalized),
    enabled: hasPublicApi && (options.enabled ?? true),
    retry: false,
    staleTime: 30_000,
    ...options,
  });
}

export function usePublicBlogDetail(slug, options = {}) {
  const hasPublicApi = Boolean(getPublicBlogsEndpoint());
  return useQuery({
    queryKey: BLOG_QUERY_KEYS.publicDetail(slug),
    queryFn: () => fetchPublicBlogBySlug(slug),
    enabled: hasPublicApi && Boolean(slug) && (options.enabled ?? true),
    retry: false,
    staleTime: 30_000,
    ...options,
  });
}

export function useAdminBlogs(params = {}, options = {}) {
  const normalized = {
    search: params.search || '',
    status: params.status || 'ALL',
    category: params.category || 'ALL',
    page: params.page || 1,
    pageSize: params.pageSize || DEFAULT_BLOGS_PAGE_SIZE,
  };
  return useQuery({
    queryKey: BLOG_QUERY_KEYS.admin.list(normalized),
    queryFn: () => listAdminBlogs(normalized),
    retry: 1,
    ...options,
  });
}

async function invalidateBlogQueries(queryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: BLOG_QUERY_KEYS.admin.all }),
    queryClient.invalidateQueries({ queryKey: ['public-blogs'] }),
  ]);
}

export function useCreateBlogMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: createAdminBlog,
    onSuccess: async (data, variables, context) => {
      await invalidateBlogQueries(queryClient);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useUpdateBlogMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateAdminBlog,
    onSuccess: async (data, variables, context) => {
      await invalidateBlogQueries(queryClient);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useUpdateBlogStatusMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: updateAdminBlogStatus,
    onSuccess: async (data, variables, context) => {
      await invalidateBlogQueries(queryClient);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}

export function useDeleteBlogMutation(options = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options;

  return useMutation({
    mutationFn: deleteAdminBlog,
    onSuccess: async (data, variables, context) => {
      await invalidateBlogQueries(queryClient);
      onSuccess?.(data, variables, context);
    },
    ...restOptions,
  });
}
