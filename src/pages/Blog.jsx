import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import blogPosts from '../data/blogIndex.json';
import { isLinked } from '../lib/focus';
import SEO from '../components/SEO';
import { heroForPost, mobileHero } from '../components/resource/heroPool';
import { publishedAtOf, byNewestFirst } from '../data/postDates';
import { ResourceHero } from '../components/resource/ResourceHero';
import './Blog.css';

// Internal service identities are normalised to the public-facing terms used
// everywhere else on the site (notably "Bridging Loans", not "Bridging Finance").
const displayService = (s) => {
    const v = (s || '').trim();
    if (/bridging/i.test(v)) return 'Bridging Loans';
    if (/^commercial mortgage/i.test(v)) return 'Commercial Mortgages';
    if (/cashflow/i.test(v)) return 'Working Capital'; // cashflow-finance was retired → working capital
    return v || 'Other';
};

// Card thumbnails: prefer the post's own hero image; fall back to a service
// image, then a sensible default, so no card is ever imageless or broken.
const SERVICE_FALLBACK = {
    'Bridging Loans': '/images/hero/bridging-3.webp',
    // Focus services added 2026-09. Their service heroes are fetched by the
    // Fetch Hero Images workflow; until that runs these fall through to
    // DEFAULT_IMG rather than breaking.
    'Secured Loans': '/images/hero/service-secured-loans.webp',
    'Bad Credit Mortgages': '/images/hero/service-bad-credit-mortgages.webp',
    'Buy To Let Refinance': '/images/hero/service-buy-to-let-refinance.webp',
    'Second Charge Mortgages': '/images/hero/service-second-charge-mortgages.webp',
    'Business Loans': '/images/hero/service-business-loans.webp',
    'Commercial Mortgages': '/images/hero/service-commercial-mortgages.webp',
    'Development Finance': '/images/hero/service-development-finance.webp',
    'Invoice Finance': '/images/hero/service-invoice-finance.webp',
    'Asset Finance': '/images/hero/service-asset-finance.webp',
    'Working Capital': '/images/hero/service-working-capital.webp',
    'Trade Finance': '/images/hero/service-trade-finance.webp',
    'Structured Finance': '/images/hero/service-structured-finance.webp',
};
// Defensive: the generator has occasionally leaked markdown links into the
// excerpt ("[text](url)"), which renders as literal text on the card. Strip to
// the anchor text so a bad excerpt can never look broken on the page.
const cleanExcerpt = (s) =>
    String(s || '').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1').replace(/\s{2,}/g, ' ').trim();

const DEFAULT_IMG = '/images/hero/service-commercial-mortgages.webp';
// heroForPost routes bridging posts through the curated pool (variety), so cards
// stop showing the content engine's duplicate per-slug stock photos and always
// match the article they link to. Service image / default cover any gaps.
const cardImage = (p) => heroForPost(p) || SERVICE_FALLBACK[displayService(p.service)] || DEFAULT_IMG;

const Blog = () => {
    const publishedPosts = useMemo(
        () =>
            [...blogPosts]
                .filter((post) => post && post.status === 'published' && isLinked(post))
                // By real publication time, not the scheduled date — the
                // bridging schedule runs days behind, which pushed newly
                // published long-form posts below older news items.
                .sort(byNewestFirst),
        []
    );

    // Filter chips: every service present with 3+ posts, most common first.
    // Smaller/one-off topics still appear under "All" so nothing is hidden.
    const filters = useMemo(() => {
        const counts = {};
        publishedPosts.forEach((p) => {
            const s = displayService(p.service);
            counts[s] = (counts[s] || 0) + 1;
        });
        return Object.entries(counts)
            .filter(([name, n]) => n >= 3 && name !== 'Other') // "Other" stays under "All"
            .sort((a, b) => b[1] - a[1])
            .map(([name]) => name);
    }, [publishedPosts]);

    const [active, setActive] = useState('All');
    const shown =
        active === 'All'
            ? publishedPosts
            : publishedPosts.filter((p) => displayService(p.service) === active);

    const formatDate = (dateStr) =>
        new Date(dateStr).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    return (
        <div className="blog-page">
            <SEO
                title="Bridging Loan & Property Finance Guides"
                description="Practical guides to bridging loans and UK property finance — auction purchases, chain breaks, refurbishment and probate."
                keywords="bridging loan guides, UK property finance, bridging loans explained, auction finance, landlord guides"
            />

            {/* "Guides", not "advice": advice is a regulated term and these articles aren't it. */}
            <ResourceHero
                title="Bridging loan and property guides"
                description="Plain answers on bridging loans for homeowners, landlords and investors, plus the property news that affects them."
                heroImage="/images/hero/home-brick-homes.webp"
                primaryCtaTo="/bridging-loan-quote"
            />

            <section className="sec">
                <div className="in">
                    {/* Filter bar */}
                    <div className="blog-filter" role="group" aria-label="Filter insights by topic">
                        <button
                            type="button"
                            className={`blog-filter-chip${active === 'All' ? ' is-active' : ''}`}
                            onClick={() => setActive('All')}
                        >
                            All <span className="blog-filter-count">{publishedPosts.length}</span>
                        </button>
                        {filters.map((name) => (
                            <button
                                key={name}
                                type="button"
                                className={`blog-filter-chip${active === name ? ' is-active' : ''}`}
                                onClick={() => setActive(name)}
                            >
                                {name}
                            </button>
                        ))}
                    </div>

                    {shown.length > 0 ? (
                        <div className="blog-grid">
                            {shown.map((post) => {
                                const svc = displayService(post.service);
                                return (
                                    <Link
                                        key={post.id}
                                        to={`/insights/${post.slug}`}
                                        className="blog-card"
                                        aria-label={post.title}
                                    >
                                        <div className="blog-card-img">
                                            <img
                                                src={mobileHero(cardImage(post))}
                                                alt=""
                                                loading="lazy"
                                                onError={(e) => {
                                                    if (e.currentTarget.src.indexOf(DEFAULT_IMG) === -1) {
                                                        e.currentTarget.src = DEFAULT_IMG;
                                                    }
                                                }}
                                            />
                                            {svc && svc !== 'Other' && (
                                                <span className="blog-card-tag">{svc}</span>
                                            )}
                                        </div>
                                        <div className="blog-card-content">
                                            <h3>{post.title}</h3>
                                            <p>{cleanExcerpt(post.metaDescription || post.excerpt)}</p>
                                            {/* "Last updated" was shown against post.date, i.e. the
                                                PUBLISH date — claiming an update that had not happened.
                                                Only say updated when updatedAt proves it. */}
                                            <p className="blog-card-date">
                                                {post.updatedAt
                                                    ? `Updated ${formatDate(post.updatedAt)}`
                                                    : formatDate(publishedAtOf(post))}
                                            </p>
                                                                                    </div>
                                    </Link>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center">
                            <h3>No articles in this topic yet.</h3>
                            <p>Try another filter or check back soon.</p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default Blog;
