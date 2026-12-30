import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import countyPages from '../data/countyIndex.json';
import SEO from '../components/SEO';
import { ORG_REF, breadcrumbSchema } from '../lib/schema';
import ResourcePage from '../components/resource/ResourcePage';
import ResourceHero from '../components/resource/ResourceHero';
import { PHONE_SCHEMA } from '../lib/contact';
import { placeHero } from '../components/resource/heroPool';

const AUTHOR = {
    name: 'Mark Higgins',
    title: 'Managing Director',
    image: '/images/mark-higgins-400.webp',
    bio: 'Mark helps landlords and homeowners across the UK with bridging loans, whether they need to stop a repossession, refinance or buy a property. He leads our client relationships and handles the more complex cases.',
    email: 'mark@boxxfinance.co.uk',
    linkedIn: 'https://www.linkedin.com/in/mark-higgins-05ab363b2/',
};

// County-level content pages — one step up from the town-level LocationPage.
// Deliberately real written content per county (coverage, market character,
// links to the major town pages), not a link-dump: see src/data/countyPages.json.
// Mirrors LocationPage.jsx's structure/schema pattern closely on purpose.
const CountyPage = () => {
    const { countySlug } = useParams();

    const normalisedSlug = decodeURIComponent(String(countySlug || ''))
        .trim()
        .replace(/^\/+|\/+$/g, '')
        .replace(/\.html$/i, '')
        .toLowerCase();

    const publishedPages = countyPages.filter((page) => page && page.status === 'published');
    const page = publishedPages.find((p) => {
        const pageSlug = String(p.slug || '').trim().replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '').toLowerCase();
        return pageSlug === normalisedSlug;
    });

    const [fullPage, setFullPage] = useState(null);
    useEffect(() => {
        if (!page) return undefined;
        let cancelled = false;
        setFullPage(null);
        fetch(`/content/counties/${encodeURIComponent(page.slug)}.json`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => { if (!cancelled) setFullPage(data); })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [page && page.slug]);

    if (!page) {
        return (
            <div data-page-type="county-not-found">
                <SEO title="Page Not Found" description="The requested county page could not be found." noIndex={true} />
                <ResourceHero plain title="Page Not Found" description="We couldn’t find that county page." primaryCtaTo="/locations" ctaLabel="See all locations" />
            </div>
        );
    }

    // FinancialService + areaServed, same "near me" logic as LocationPage but
    // scoped to an AdministrativeArea (the county) rather than a City.
    const localServiceSchema = {
        '@context': 'https://schema.org',
        '@type': 'FinancialService',
        name: `Bridging Loans ${page.county} — Boxx Finance`,
        url: `https://boxxfinance.co.uk/locations/county/${page.slug}`,
        telephone: PHONE_SCHEMA,
        areaServed: { '@type': 'AdministrativeArea', name: page.county, containedInPlace: { '@type': 'Country', name: 'United Kingdom' } },
        provider: ORG_REF,
        serviceType: 'Bridging Loans',
    };
    const crumbs = breadcrumbSchema([['Locations', '/locations'], [page.county, `/locations/county/${page.slug}`]]);
    const pageSchema = fullPage && fullPage.faqSchema
        ? [localServiceSchema, crumbs, fullPage.faqSchema]
        : [localServiceSchema, crumbs];
    const displayTitle = (page.title || '').split('|')[0].trim();
    const heroDescription = page.metaDescription || displayTitle;

    return (
        <div data-page-type="county-page">
            <SEO
                title={page.metaTitle || page.title}
                description={page.metaDescription || page.title}
                keywords={[page.title, page.county, 'bridging loans', 'commercial finance']}
                schema={pageSchema}
                type="article"
                canonical={`/locations/county/${page.slug}`}
            />
            <ResourcePage
                crumb={<><Link to="/locations">Locations</Link> &nbsp;/&nbsp; {page.county}</>}
                locationSlug={page.slug}
                formPage={`County: /locations/county/${page.slug}`}
                title={displayTitle}
                heroDescription={heroDescription}
                heroImage={placeHero(page)}
                photoCredit={fullPage ? fullPage.photoCredit : null}
                service="Bridging Finance"
                author={AUTHOR}
                contentHtml={fullPage ? (fullPage.content || '<p>No page content found.</p>') : null}
                faqSchema={fullPage ? fullPage.faqSchema : null}
            />
        </div>
    );
};

export default CountyPage;
