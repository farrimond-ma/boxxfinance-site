import React from 'react';
import { Link } from 'react-router-dom';
import { isLinked } from '../lib/focus';
import SEO from '../components/SEO';
import { ResourceHero, FinalCtaBand } from '../components/resource/ResourceHero';
// Index files, not the full data: this page only needs slug/location/service/
// status. Importing locationPages.json + countyPages.json pulled ~4MB of page
// HTML into the client bundle (369 article bodies in the built JS) for every
// visitor to every page, which is what dragged mobile performance to 59.
import locationPages from '../data/locationIndex.json';
import countyPages from '../data/countyIndex.json';
import { countyForTown, nationForCounty } from '../data/townCounties';

const countySlugByName = new Map(
    countyPages.filter((c) => c.status === 'published').map((c) => [c.county, c.slug])
);
import '../components/resource/ResourcePage.css'; // shared hero design language
import './Locations.css';

/**
 * /locations — the hub page that gives every location page an internal link.
 *
 * Why this exists: 155 of 209 location pages had NO internal links anywhere on
 * the site — their only discovery path was the sitemap, and Google was
 * reporting them as "URL is unknown to Google" (verified via the URL
 * Inspection watchdog, 21 Jul 2026). Sitemap-only programmatic pages get
 * deprioritised; a footer-linked hub gives each one a crawl path.
 *
 * Design mirrors the funding-solutions hub: property-image hero with CTAs and
 * trust list, pill-style town links, a mid-page CTA after the bridging block,
 * and the shared FinalCtaBand.
 */

// The data's service names are inconsistent ("Business Loans" vs
// "business-loans") and use the internal "Bridging Finance" taxonomy value.
// Normalise for grouping, and display "Bridging Loans" per the sitewide
// terminology decision.
const DISPLAY_NAMES = {
    'bridging finance': 'Bridging Loans',
    'business loans': 'Business Loans',
    'development finance': 'Development Finance',
    'invoice finance': 'Invoice Finance',
    'asset finance': 'Asset Finance',
    'commercial mortgages': 'Commercial Mortgages',
    'working capital': 'Working Capital',
    'trade finance': 'Trade Finance',
    'asset refinance': 'Asset Refinance',
    'merchant cash advance': 'Merchant Cash Advance',
    'structured finance': 'Structured Finance',
    'tax & vat funding': 'Tax & VAT Funding',
};

const normaliseService = (raw) => {
    const key = String(raw || '').replace(/-/g, ' ').trim().toLowerCase();
    return DISPLAY_NAMES[key] || key.replace(/\b\w/g, (c) => c.toUpperCase());
};

const buildGroups = () => {
    const groups = new Map();
    for (const page of locationPages) {
        if (page.status && page.status !== 'published') continue;
        if (!page.slug || !page.location || !isLinked(page)) continue;
        const service = normaliseService(page.service);
        if (!groups.has(service)) groups.set(service, []);
        groups.get(service).push({ slug: page.slug, location: page.location });
    }
    for (const towns of groups.values()) {
        towns.sort((a, b) => a.location.localeCompare(b.location));
    }
    // Bridging Loans first (the strategic focus), then by section size.
    return [...groups.entries()].sort((a, b) => {
        if (a[0] === 'Bridging Loans') return -1;
        if (b[0] === 'Bridging Loans') return 1;
        return b[1].length - a[1].length;
    });
};

// Nests towns Nation > County > Town for the Bridging Loans section — the only
// group with enough volume (210 towns) to need it. Towns with no county match
// go in "Other locations" rather than being silently dropped or guessed at.
const NATION_ORDER = ['England', 'Scotland', 'Wales', 'Northern Ireland'];

const groupByCounty = (towns) => {
    const nations = new Map();
    const unmatched = [];
    for (const t of towns) {
        const county = countyForTown(t.location);
        if (!county) { unmatched.push(t); continue; }
        const nation = nationForCounty(county);
        if (!nations.has(nation)) nations.set(nation, new Map());
        const counties = nations.get(nation);
        if (!counties.has(county)) counties.set(county, []);
        counties.get(county).push(t);
    }
    const ordered = NATION_ORDER
        .filter((n) => nations.has(n))
        .map((nation) => ({
            nation,
            counties: [...nations.get(nation).entries()]
                .sort((a, b) => a[0].localeCompare(b[0])),
        }));
    return { ordered, unmatched };
};

const Locations = () => {
    const groups = buildGroups();
    const total = groups.reduce((n, [, towns]) => n + towns.length, 0);
    const [bridging, ...otherServices] = groups;
    const { ordered: bridgingByNation, unmatched: bridgingUnmatched } = groupByCounty(bridging[1]);

    return (
        <>
            <SEO
                title="UK Locations | Bridging Loans Across the UK"
                description={`Bridging loans and development finance arranged across ${total} UK towns and cities. Find your county or town and see how it works there.`}
                keywords="bridging loans UK locations, bridging loans near me, UK bridging loan broker"
            />

            <ResourceHero
                title="Where we arrange loans"
                description={`We arrange bridging loans all over the UK. Find your town below, from ${total} we’ve written about. The same team handles every case.`}
                heroImage="/images/hero/home-older-terraces.webp"
                primaryCtaTo="/chat-about-funding/bridging-loans"
            />

            <div className="in locations-body">
                {/* Bridging first — the strategic focus gets its own framing */}
                <section className="locations-section" aria-labelledby="loc-bridging">
                    <h2 id="loc-bridging">
                        {bridging[0]} <span className="locations-count">{bridging[1].length} locations</span>
                    </h2>
                    <p className="locations-section-lead">
                        Pick your county or town to see how bridging loans work there and what lenders look for.
                    </p>

                    {bridgingByNation.map(({ nation, counties }) => (
                        <div className="locations-nation" key={nation}>
                            {bridgingByNation.length > 1 && <h3 className="locations-nation-title">{nation}</h3>}
                            <div className="locations-county-grid">
                                {counties.map(([county, towns]) => (
                                    <div className="locations-county" key={county}>
                                        <h4>
                                            {countySlugByName.has(county)
                                                ? <Link to={`/locations/county/${countySlugByName.get(county)}`}>{county}</Link>
                                                : county}
                                        </h4>
                                        <ul className="locations-grid locations-grid-compact">
                                            {towns.map((t) => (
                                                <li key={t.slug}>
                                                    <Link to={`/locations/${t.slug}`}>{t.location}</Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}

                    {bridgingUnmatched.length > 0 && (
                        <div className="locations-county">
                            <h4>Other locations</h4>
                            <ul className="locations-grid locations-grid-compact">
                                {bridgingUnmatched.map((t) => (
                                    <li key={t.slug}>
                                        <Link to={`/locations/${t.slug}`}>{t.location}</Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </section>

                {/* Mid-page CTA between bridging and development */}
                <div className="locations-midcta">
                    <div>
                        <h3>Need a bridging loan where you are?</h3>
                        <p>Tell us about the property and when you need the money.</p>
                    </div>
                    <Link to="/chat-about-funding/bridging-loans" className="b">
                        Get my free quote
                    </Link>
                </div>

                {otherServices.map(([service, towns]) => (
                    <section key={service} className="locations-section" aria-labelledby={`loc-${service.replace(/\W+/g, '-')}`}>
                        <h2 id={`loc-${service.replace(/\W+/g, '-')}`}>
                            {service} <span className="locations-count">{towns.length} locations</span>
                        </h2>
                        <ul className="locations-grid">
                            {towns.map((t) => (
                                <li key={t.slug}>
                                    <Link to={`/locations/${t.slug}`}>{t.location}</Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}

                <p className="locations-anywhere">
                    Can’t see your town? We cover the whole of the UK, so{' '}
                    <Link className="link" to="/chat-about-funding">tell us what you need</Link>.
                </p>
            </div>

            <FinalCtaBand ctaTo="/chat-about-funding/bridging-loans" />
        </>
    );
};

export default Locations;
