import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { createTestQueryClient } from '@/tests/testUtils';
import {
  BLOG_POSTS,
  CASE_STUDY_TEMPLATES,
  PORTFOLIO_ITEMS,
  SAMPLE_TEMPLATE_LABEL,
} from '@/features/website/data/workWebsiteData';
import { PortfolioPage } from '@/features/website/pages/PortfolioPage';
import { CaseStudiesPage } from '@/features/website/pages/CaseStudiesPage';
import { CaseStudyDetailPage } from '@/features/website/pages/CaseStudyDetailPage';
import { PricingPage } from '@/features/website/pages/PricingPage';
import { BlogPage } from '@/features/website/pages/BlogPage';
import { BlogDetailPage } from '@/features/website/pages/BlogDetailPage';

function renderWorkRoute(initialEntry) {
  const queryClient = createTestQueryClient();
  return render(
    <AppProviders queryClient={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/case-studies" element={<CaseStudiesPage />} />
          <Route path="/case-studies/:slug" element={<CaseStudyDetailPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogDetailPage />} />
          <Route path="/contact" element={<div>Contact Route</div>} />
        </Routes>
      </MemoryRouter>
    </AppProviders>
  );
}

describe('Public website work, pricing, and editorial pages', () => {
  it('renders PortfolioPage with illustrative template badges and filters by category', async () => {
    const user = userEvent.setup();
    renderWorkRoute('/portfolio');

    expect(
      screen.getByRole('heading', { name: /Solution Portfolio & Architecture Blueprints/i })
    ).toBeInTheDocument();
    expect(document.title).toBe('Portfolio | Friendship');
    expect(screen.getAllByText(SAMPLE_TEMPLATE_LABEL).length).toBeGreaterThan(0);
    expect(screen.getByText(PORTFOLIO_ITEMS[0].title)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'AI & Automation' }));
    expect(screen.getByText('Assisted Support Triage & Knowledge Routing')).toBeInTheDocument();
    expect(
      screen.queryByText('Unified Client & Delivery Operations Portal')
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Unified Client & Delivery Operations Portal')).toBeInTheDocument();
  });

  it('renders CaseStudiesPage with category filter, search, and clear-filters empty state', async () => {
    const user = userEvent.setup();
    renderWorkRoute('/case-studies');

    expect(screen.getByRole('heading', { name: /Case Study Templates/i })).toBeInTheDocument();
    expect(document.title).toBe('Case Studies | Friendship');
    expect(screen.getByText(CASE_STUDY_TEMPLATES[0].title)).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Search case studies/i);
    await user.type(searchInput, 'no-such-project-xyz');

    expect(screen.getByText('No matching case study templates')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText(CASE_STUDY_TEMPLATES[0].title)).toBeInTheDocument();
  });

  it('renders CaseStudyDetailPage for valid slug and clean fallback for unknown slug', () => {
    const target = CASE_STUDY_TEMPLATES[0];
    const { unmount } = renderWorkRoute(`/case-studies/${target.slug}`);

    expect(screen.getByRole('heading', { name: target.title })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Problem & Operational Challenge/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Architecture Approach/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Core Deliverables/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Outcome Template/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start an Enquiry/i })).toHaveAttribute(
      'href',
      '/contact'
    );

    unmount();

    renderWorkRoute('/case-studies/unknown-slug-check');
    expect(screen.getByText('Case study template not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Case Studies/i })).toHaveAttribute(
      'href',
      '/case-studies'
    );
  });

  it('renders PricingPage with all four engagement models and clear scope disclaimers', () => {
    renderWorkRoute('/pricing');

    expect(
      screen.getByRole('heading', { name: /Engagement Models & Commercial Scoping/i })
    ).toBeInTheDocument();
    expect(document.title).toBe('Pricing & Engagement Models | Friendship');

    expect(screen.getByRole('heading', { name: 'Custom Website Development Plans' })).toBeInTheDocument();
    expect(screen.getByText('₹2,999')).toBeInTheDocument();
    expect(screen.getByText('₹4,999')).toBeInTheDocument();
    expect(screen.getByText('₹12,999')).toBeInTheDocument();
    expect(screen.getByText('₹24,999+')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Fixed-Scope Discovery / MVP' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dedicated Team' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Advisory Retainer' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Time & Material' })).toBeInTheDocument();

    expect(screen.getByRole('alert')).toHaveTextContent(/no binding public rates/i);
    expect(
      screen.getByText(/does not publish generic flat rates or binding online quotes/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start an Enquiry/i })).toHaveAttribute(
      'href',
      '/contact'
    );
  });

  it('renders BlogPage with category tabs, search filtering, and clear-filters empty state', async () => {
    const user = userEvent.setup();
    renderWorkRoute('/blog');

    expect(
      screen.getByRole('heading', { name: /Blog & Technical Perspectives/i })
    ).toBeInTheDocument();
    expect(document.title).toBe('Blog & Engineering Notes | Friendship');
    expect(screen.getByText(BLOG_POSTS[0].title)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Architecture' }));
    expect(
      screen.getByText('Contract-First Delivery for React and Spring Boot Teams')
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Pragmatic Cloud Readiness for Growing Businesses')
    ).not.toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Search articles/i);
    await user.type(searchInput, 'zzzz-unmatched-topic');
    expect(screen.getByText('No articles match your filters')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(
      screen.getByText('Pragmatic Cloud Readiness for Growing Businesses')
    ).toBeInTheDocument();
  });

  it('renders BlogDetailPage for valid slug and clean fallback for unknown slug', () => {
    const post = BLOG_POSTS[0];
    const { unmount } = renderWorkRoute(`/blog/${post.slug}`);

    expect(screen.getByRole('heading', { name: post.title })).toBeInTheDocument();
    expect(screen.getByText(post.readTime)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Key Takeaways' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: post.sections[0].heading })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Related Articles' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start an Enquiry/i })).toHaveAttribute(
      'href',
      '/contact'
    );

    unmount();

    renderWorkRoute('/blog/non-existent-article');
    expect(screen.getByText('Article not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Blog/i })).toHaveAttribute('href', '/blog');
  });
});
