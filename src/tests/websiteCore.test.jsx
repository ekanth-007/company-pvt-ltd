import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SERVICES_CATALOG } from '@/features/website/data/coreWebsiteData';
import { AboutPage } from '@/features/website/pages/AboutPage';
import { HomePage } from '@/features/website/pages/HomePage';
import { IndustriesPage } from '@/features/website/pages/IndustriesPage';
import { ItConsultingPage } from '@/features/website/pages/ItConsultingPage';
import { ServiceDetailPage } from '@/features/website/pages/ServiceDetailPage';
import { ServicesPage } from '@/features/website/pages/ServicesPage';
import { TechnologiesPage } from '@/features/website/pages/TechnologiesPage';

function renderCoreRoute(initialPath, element) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:slug" element={<ServiceDetailPage />} />
        <Route path="/it-consulting" element={<ItConsultingPage />} />
        <Route path="/industries" element={<IndustriesPage />} />
        <Route path="/technologies" element={<TechnologiesPage />} />
        {element ? <Route path="*" element={element} /> : null}
      </Routes>
    </MemoryRouter>
  );
}

describe('Core public website pages', () => {
  it('renders HomePage with hero, positioning, process, links, and SEO title', () => {
    renderCoreRoute('/');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Practical Software Engineering & IT Consulting for Growing Businesses/i,
      })
    ).toBeInTheDocument();
    expect(document.title).toBe('IT Services & Consulting | Friendship');
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      expect.stringContaining('Friendship')
    );

    expect(
      screen.getByRole('heading', { name: /Engineering clarity from discovery/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /A disciplined delivery process/i })
    ).toBeInTheDocument();

    const enquiryLinks = screen.getAllByRole('link', { name: /Start an Enquiry/i });
    expect(enquiryLinks.length).toBeGreaterThanOrEqual(2);
    expect(enquiryLinks[0]).toHaveAttribute('href', '/contact');

    expect(screen.getByRole('link', { name: /Explore Services/i })).toHaveAttribute(
      'href',
      '/services'
    );
    expect(screen.getByRole('link', { name: /View all 10 services/i })).toHaveAttribute(
      'href',
      '/services'
    );
  });

  it('renders AboutPage with story, mission, values, and disciplines', () => {
    renderCoreRoute('/about');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Building Strong Connections Through Technology/i,
      })
    ).toBeInTheDocument();
    expect(document.title).toBe('About Friendship | Friendship');
    expect(screen.getByRole('heading', { name: /Our Purpose & Story/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Values that guide our work/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Multidisciplinary Engineering & Advisory Capabilities/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore Careers/i })).toHaveAttribute(
      'href',
      '/careers'
    );
  });

  it('renders ServicesPage with all 10 PRD service categories and working category filter', async () => {
    const user = userEvent.setup();
    renderCoreRoute('/services');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Software Engineering & IT Consulting Services/i,
      })
    ).toBeInTheDocument();
    expect(SERVICES_CATALOG).toHaveLength(10);

    for (const service of SERVICES_CATALOG) {
      expect(screen.getByRole('heading', { name: service.title })).toBeInTheDocument();
      const detailLink = screen.getByRole('link', {
        name: new RegExp(`View ${service.title} Details`, 'i'),
      });
      expect(detailLink).toHaveAttribute('href', `/services/${service.slug}`);
    }

    await user.click(screen.getByRole('button', { name: 'Security & Trust' }));
    expect(screen.getByRole('heading', { name: 'Cybersecurity' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Custom Software' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByRole('heading', { name: 'Custom Software' })).toBeInTheDocument();
  });

  it('renders ServiceDetailPage for known slugs with FAQ toggle and links', async () => {
    const user = userEvent.setup();
    renderCoreRoute('/services/custom-software');

    expect(screen.getByRole('heading', { level: 1, name: 'Custom Software' })).toBeInTheDocument();
    expect(document.title).toBe('Custom Software | Friendship');
    expect(screen.getByRole('heading', { name: /Problem we help solve/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /What Friendship delivers/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Delivery Process/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Typical Deliverables/i })).toBeInTheDocument();

    const secondFaqButton = screen.getByRole('button', {
      name: /Can custom software integrate with our existing accounting or CRM tools/i,
    });
    expect(secondFaqButton).toHaveAttribute('aria-expanded', 'false');
    await user.click(secondFaqButton);
    expect(secondFaqButton).toHaveAttribute('aria-expanded', 'true');

    expect(screen.getByRole('link', { name: /Enquire About Custom Software/i })).toHaveAttribute(
      'href',
      '/contact'
    );
  });

  it('renders clean not-found handling for unknown service slugs', () => {
    renderCoreRoute('/services/unknown-capability');

    expect(screen.getByRole('heading', { name: /Service not found/i })).toBeInTheDocument();
    expect(document.title).toBe('Service Not Found | Friendship');
    expect(screen.getByRole('link', { name: /Browse All Services/i })).toHaveAttribute(
      'href',
      '/services'
    );
    expect(screen.getByRole('link', { name: /Start an Enquiry/i })).toHaveAttribute(
      'href',
      '/contact'
    );
  });

  it('renders ItConsultingPage with discovery, architecture, modernization, and advisory offerings', () => {
    renderCoreRoute('/it-consulting');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Technology Advisory Grounded in Engineering Reality/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Technical Discovery & Scoping/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /System & API Architecture/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Legacy Modernization/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Ongoing Technology Advisory/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Request a Consulting Discussion/i })).toHaveAttribute(
      'href',
      '/contact'
    );
  });

  it('renders IndustriesPage with industry cards and solution narratives', () => {
    renderCoreRoute('/industries');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Tailored Technology Solutions Across Growing Sectors/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Startups & SaaS Ventures/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Professional & B2B Services/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Manufacturing & Industrial SMEs/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Discuss Your Sector/i })).toHaveAttribute(
      'href',
      '/contact'
    );
  });

  it('renders TechnologiesPage with categories and explicit non-certification disclaimer', () => {
    renderCoreRoute('/technologies');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Proven, Maintainable Technologies Chosen for Long-Term Fit/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      /does not imply official vendor partnership, formal certification, or endorsement/i
    );
    expect(screen.getByRole('heading', { name: /Frontend & User Interface/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Backend & API Engineering/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Quality, Testing & Security Practices/i })
    ).toBeInTheDocument();
  });
});
