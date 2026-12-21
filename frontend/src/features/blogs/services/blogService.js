import { http } from '@/services/api/http';

export const DEFAULT_BLOGS_PAGE_SIZE = 10;

function readEnvEndpoint(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

export function getPublicBlogsEndpoint() {
  const configured = readEnvEndpoint('VITE_PUBLIC_BLOGS_ENDPOINT');
  if (configured) {
    return configured;
  }
  const enquiryEndpoint = readEnvEndpoint('VITE_PUBLIC_ENQUIRY_ENDPOINT');
  if (enquiryEndpoint) {
    return enquiryEndpoint.replace(/\/enquiries\/?$/, '/blogs');
  }
  return '';
}

export function getAdminBlogsEndpoint() {
  return readEnvEndpoint('VITE_ADMIN_BLOGS_ENDPOINT') || '/admin/blogs';
}

export async function fetchPublicBlogs(params = {}) {
  const endpoint = getPublicBlogsEndpoint();
  if (!endpoint) {
    return null;
  }
  const response = await http.get(endpoint, {
    params: {
      category: params.category && params.category !== 'All' ? params.category : undefined,
      search: params.search || undefined,
    },
  });
  return response?.data ?? null;
}

export async function fetchPublicBlogBySlug(slug) {
  const endpoint = getPublicBlogsEndpoint();
  if (!endpoint || !slug) {
    return null;
  }
  const response = await http.get(`${endpoint}/${encodeURIComponent(String(slug).trim())}`);
  return response?.data ?? null;
}

export async function listAdminBlogs(params = {}) {
  const endpoint = getAdminBlogsEndpoint();
  const response = await http.get(endpoint, {
    params: {
      search: params.search || undefined,
      status: params.status && params.status !== 'ALL' ? params.status : undefined,
      category: params.category && params.category !== 'ALL' ? params.category : undefined,
      page: params.page || 1,
      pageSize: params.pageSize || DEFAULT_BLOGS_PAGE_SIZE,
    },
  });
  const data = response?.data || {};
  const page = Number(data.page || params.page || 1);
  const pageSize = Number(data.pageSize || params.pageSize || DEFAULT_BLOGS_PAGE_SIZE);
  const totalItems = Number(data.totalItems || (Array.isArray(data.items) ? data.items.length : 0));
  const totalPages = Math.max(1, Number(data.totalPages || Math.ceil(totalItems / pageSize) || 1));

  return {
    items: Array.isArray(data.items) ? data.items : [],
    capabilities: data.capabilities || {},
    summary: data.summary || { total: 0, published: 0, draft: 0, archived: 0 },
    pagination: { page, pageSize, totalItems, totalPages },
  };
}

export async function getAdminBlog(id) {
  const endpoint = getAdminBlogsEndpoint();
  const response = await http.get(`${endpoint}/${encodeURIComponent(String(id).trim())}`);
  return response?.data?.item ?? response?.data ?? null;
}

export async function createAdminBlog(payload) {
  const endpoint = getAdminBlogsEndpoint();
  const response = await http.post(endpoint, payload);
  return {
    item: response?.data?.item ?? response?.data ?? null,
    message: 'Blog article created successfully.',
  };
}

export async function updateAdminBlog({ id, payload }) {
  const endpoint = getAdminBlogsEndpoint();
  const response = await http.put(`${endpoint}/${encodeURIComponent(String(id).trim())}`, payload);
  return {
    item: response?.data?.item ?? response?.data ?? null,
    message: 'Blog article updated successfully.',
  };
}

export async function updateAdminBlogStatus({ id, status }) {
  const endpoint = getAdminBlogsEndpoint();
  const response = await http.patch(
    `${endpoint}/${encodeURIComponent(String(id).trim())}/status`,
    { status }
  );
  return {
    item: response?.data?.item ?? response?.data ?? null,
    message: `Blog status updated to ${status}.`,
  };
}

export async function deleteAdminBlog(id) {
  const endpoint = getAdminBlogsEndpoint();
  const response = await http.delete(`${endpoint}/${encodeURIComponent(String(id).trim())}`);
  return {
    message: response?.data?.message || 'Blog article deleted successfully.',
  };
}
