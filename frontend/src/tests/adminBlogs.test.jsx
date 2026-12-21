import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { AdminBlogsPage } from '@/features/blogs/pages/AdminBlogsPage';
import { BlogDetailPage } from '@/features/website/pages/BlogDetailPage';
import { BlogPage } from '@/features/website/pages/BlogPage';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

function renderBlogRoutes(initialEntries = ['/admin/blogs']) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/admin/blogs" element={<AdminBlogsPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('Admin Blogs & Public Blog CMS integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('lists blogs and creates a new blog article from AdminBlogsPage', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_ADMIN_BLOGS_ENDPOINT', '/api/admin/blogs');

    const storedPosts = [
      {
        id: 1,
        slug: 'contract-first-delivery',
        title: 'Contract-First Delivery',
        category: 'Architecture',
        publishedLabel: 'Editorial Guide',
        readTime: '6 min read',
        authorRole: 'Friendship Architecture Practice',
        summary: 'Aligning OpenAPI contracts and Zod schemas.',
        takeaways: ['Treat backend as source of truth.'],
        sections: [{ heading: 'Overview', paragraphs: ['First paragraph.'] }],
        status: 'PUBLISHED',
        updatedAt: '2026-12-17T10:00:00Z',
      },
    ];

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/api/admin/blogs') {
        return {
          data: {
            items: storedPosts,
            page: 1,
            pageSize: 10,
            totalItems: storedPosts.length,
            totalPages: 1,
            summary: { total: storedPosts.length, published: storedPosts.length, draft: 0, archived: 0 },
            capabilities: { canCreate: true, canEdit: true, canDelete: true },
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const postSpy = vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
      if (url === '/api/admin/blogs') {
        const created = { id: 2, slug: 'new-testing-article', ...payload, updatedAt: '2026-12-17T10:30:00Z' };
        storedPosts.unshift(created);
        return { data: { item: created } };
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    renderBlogRoutes(['/admin/blogs']);

    expect(await screen.findByText('Contract-First Delivery')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add Blog Post/i }));
    await user.type(screen.getByLabelText(/Article Title/i), 'New Testing Article');
    await user.type(
      screen.getByLabelText(/Summary \/ Excerpt/i),
      'A practical walkthrough of admin-published articles.'
    );
    await user.type(screen.getByLabelText(/Key takeaway 1/i), 'Always verify end-to-end persistence.');
    await user.type(screen.getByLabelText(/Section Heading/i), 'Why CMS Blogs Matter');
    await user.type(
      screen.getByLabelText(/Section Content/i),
      'Publishing from the Admin portal keeps website notes fresh.'
    );

    await user.click(screen.getByRole('button', { name: /Create Blog Post/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/api/admin/blogs',
        expect.objectContaining({
          title: 'New Testing Article',
          slug: 'new-testing-article',
          status: 'PUBLISHED',
        })
      );
    });

    expect(await screen.findByText('New Testing Article')).toBeInTheDocument();
  });

  it('loads published blogs dynamically on BlogPage and BlogDetailPage when public endpoint is configured', async () => {
    vi.stubEnv('VITE_PUBLIC_BLOGS_ENDPOINT', '/api/public/blogs');

    const dynamicPost = {
      id: 9,
      slug: 'admin-added-cloud-article',
      title: 'Admin Added Cloud Article',
      category: 'Cloud & Security',
      publishedAt: '17 Dec 2026',
      readTime: '4 min read',
      authorRole: 'Friendship Editorial Team',
      summary: 'Published directly from the Admin blog management dashboard.',
      takeaways: ['Live API sync works smoothly.'],
      sections: [{ heading: 'Live Rollout', paragraphs: ['This post came from the backend API.'] }],
    };

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/api/public/blogs') {
        return {
          data: {
            items: [dynamicPost],
            categories: ['All', 'Cloud & Security'],
            total: 1,
          },
        };
      }
      if (url === '/api/public/blogs/admin-added-cloud-article') {
        return { data: dynamicPost };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const listView = renderBlogRoutes(['/blog']);
    expect(await screen.findByText('Admin Added Cloud Article')).toBeInTheDocument();
    listView.unmount();

    renderBlogRoutes(['/blog/admin-added-cloud-article']);
    expect(await screen.findByRole('heading', { name: 'Admin Added Cloud Article' })).toBeInTheDocument();
    expect(screen.getByText('This post came from the backend API.')).toBeInTheDocument();
  });
});
