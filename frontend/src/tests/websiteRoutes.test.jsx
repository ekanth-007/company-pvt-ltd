import { screen } from '@testing-library/react';
import { SERVICES_CATALOG } from '@/features/website/data/coreWebsiteData';
import { BLOG_POSTS, CASE_STUDY_TEMPLATES } from '@/features/website/data/workWebsiteData';
import { CAREER_ROLE_TEMPLATES } from '@/features/website/data/engageWebsiteData';
import { renderWithRouter } from '@/tests/testUtils';

const PHASE_2_ROUTE_CASES = [
  { path: '/', heading: /Practical Software Engineering & IT Consulting for Growing Businesses/i },
  { path: '/about', heading: /Building Strong Connections Through Technology/i },
  { path: '/services', heading: /Software Engineering & IT Consulting Services/i },
  {
    path: `/services/${SERVICES_CATALOG[0].slug}`,
    heading: SERVICES_CATALOG[0].title,
  },
  { path: '/it-consulting', heading: /Technology Advisory Grounded in Engineering Reality/i },
  { path: '/industries', heading: /Tailored Technology Solutions Across Growing Sectors/i },
  { path: '/technologies', heading: /Proven, Maintainable Technologies Chosen for Long-Term Fit/i },
  { path: '/portfolio', heading: /Solution Portfolio & Architecture Blueprints/i },
  { path: '/case-studies', heading: /Case Study Templates/i },
  {
    path: `/case-studies/${CASE_STUDY_TEMPLATES[0].slug}`,
    heading: CASE_STUDY_TEMPLATES[0].title,
  },
  { path: '/pricing', heading: /Engagement Models & Commercial Scoping/i },
  { path: '/blog', heading: /Blog & Technical Perspectives/i },
  {
    path: `/blog/${BLOG_POSTS[0].slug}`,
    heading: BLOG_POSTS[0].title,
  },
  { path: '/careers', heading: /Build Reliable Software & Advisory With Us/i },
  {
    path: `/careers/${CAREER_ROLE_TEMPLATES[0].slug}`,
    heading: CAREER_ROLE_TEMPLATES[0].title,
  },
  { path: '/contact', heading: /Contact Friendship/i },
  { path: '/faq', heading: /Frequently Asked Questions/i },
  { path: '/privacy', heading: /Privacy Policy \(Draft Template\)/i },
  { path: '/terms', heading: /Terms of Use \(Draft Template\)/i },
];

describe('Phase 2 public corporate website route wiring', () => {
  it.each(PHASE_2_ROUTE_CASES)(
    'renders $path inside PublicLayout with page heading and footer',
    async ({ path, heading }) => {
      renderWithRouter([path]);

      expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      expect(screen.getByText(/Friendship\. All rights reserved\./i)).toBeInTheDocument();
    }
  );
});
