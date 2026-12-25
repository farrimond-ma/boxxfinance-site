import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import QuoteForm from '../components/QuoteForm';
import { DEALS } from '../data/deals';
import { PHONE, PHONE_HREF } from '../lib/contact';
import './AdLandingBridgingLoans.css';

/**
 * Paid-traffic landing page for Meta/Google ads campaigns targeting
 * "bridging loans" — deliberately minimal chrome (no nav, no footer links)
 * and a single-step form right in the hero, matching the high-converting
 * structure of competitor PPC landing pages (form-beside-hero, trust bullet
 * strip, proof, 3-step process, FAQ, compliance footer).
 *
 * noIndex: this is a paid-traffic page, not meant to rank organically or
 * compete with /funding-solutions/bridging-loans in search — excluded from
 * the sitemap for the same reason (see scripts/generate-sitemap.js).
 *
 * No invented rates or figures — every number here (LTV, term, completion
 * time) is pulled from the vetted bridging-loans service content in
 * src/data/services.jsx, not made up for this page.
 */

const TRUST_BULLETS = [
    'Funding from £50,000+',
    'Terms up to 24 months',
    'Day 1 Refinance for Cash Purchases',
];

const USE_CASES = ['Auction purchases', 'Chain breaks', 'Refurbishment projects', 'Planning gain', 'Short-term refinancing'];

const STEPS = [
    { n: '01', title: 'Tell us what you need', text: 'Share the basics — property, amount, timing — using the form above.' },
    { n: '02', title: 'We compare the market', text: 'We match your deal to the right lender from our panel of lenders, structured around your exit.' },
    { n: '03', title: 'Get your terms', text: 'A specialist calls you back with indicative terms, usually the same working day.' },
];

const FAQS = [
    { q: 'How quickly can a bridging loan be arranged?', a: 'In some cases, funding can complete within 7 to 14 days, subject to valuation and legal process. Timing depends on how quickly a valuation and legal work can be completed.' },
    { q: 'What is the typical term of a bridging loan?', a: 'Most facilities run from 3 to 18 months, structured around your specific exit — a sale, a refinance onto a commercial mortgage, or completion of a development.' },
    { q: 'What loan-to-value is available?', a: 'Typically 60% to 75%, depending on the asset type and your exit strategy. We structure the facility around the exit, not just the headline rate.' },
    { q: 'Can interest be rolled up rather than paid monthly?', a: 'Yes. Interest can often be retained or rolled into the facility, reducing monthly payment pressure during the term.' },
    { q: 'Is a bridging loan regulated?', a: 'It depends on the property. Loans secured on a residential property you or a family member will live in are regulated; bridging for investment or commercial property is typically unregulated. We arrange both.' },
];

const AdLandingBridgingLoans = () => {
    const [openFaq, setOpenFaq] = useState(0);

    return (
        <div className="adlp">
            <SEO
                title="Bridging Loans UK | Fast Funding Quote"
                description="Fast bridging loans from £50,000. Panel-of-lenders comparison, terms from 3 to 18 months. Get a same-day quote from Boxx Finance."
                noIndex={true}
            />

            <header className="adlp-header">
                <Link to="/" className="adlp-logo">
                    <img src="/images/site/logo_black.webp" alt="Boxx Finance" />
                </Link>
            </header>

            {/* Pinned (not pickHero's hash) — same reasoning as /partners: a
                paid-traffic, conversion-focused page shouldn't gamble on
                whichever image the hash lands on. bridging-5.webp is the
                bright terraced-street shot already vetted for this use. */}
            <section className="adlp-hero has-hero-image" style={{
                '--hero-image': 'url("/images/hero/bridging-5.webp")',
                '--hero-image-mobile': 'url("/images/hero/bridging-5-800.webp")',
            }}>
                <div className="adlp-hero-inner">
                    <div className="adlp-hero-copy">
                        <h1>Fast Bridging Loans, <span className="text-highlight">Structured Properly</span></h1>
                        <p className="adlp-hero-lead">
                            Bridging loans from a panel of lenders for auction purchases, chain breaks, refurbishment and
                            short-term refinancing. We structure every facility around your exit — not just the rate.
                        </p>
                        <ul className="adlp-bullets">
                            {TRUST_BULLETS.map((b) => (
                                <li key={b}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    {b}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="adlp-form-card" id="quote-form">
                        <h2>Get your bridging loan quote</h2>
                        <p className="adlp-form-sub">Free, with no obligation.</p>
                        <QuoteForm page="Ad page: /ads/bridging-loans" />
                    </div>
                </div>
            </section>

            <section className="adlp-usecases">
                <p className="adlp-usecases-label">Funding arranged for:</p>
                <div className="adlp-usecases-chips">
                    {USE_CASES.map((u) => <span key={u}>{u}</span>)}
                </div>
            </section>

            <section className="adlp-deals">
                <div className="adlp-section-header">
                    <h2>Recent loans we’ve arranged</h2>
                </div>
                <div className="adlp-deals-grid">
                    {DEALS.map(([amount, title, text, days]) => (
                        <div className="adlp-deal-card" key={title}>
                            <div className="adlp-deal-amount">{amount}</div>
                            <h3>{title}</h3>
                            <p>{text}</p>
                            <p>Completed in <strong>{days}</strong></p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="adlp-steps">
                <div className="adlp-section-header">
                    <h2>How It Works</h2>
                </div>
                <div className="adlp-steps-grid">
                    {STEPS.map((s) => (
                        <div className="adlp-step" key={s.n}>
                            <span className="adlp-step-n">{s.n}</span>
                            <h3>{s.title}</h3>
                            <p>{s.text}</p>
                        </div>
                    ))}
                </div>
                <div className="adlp-steps-cta">
                    <a href="#quote-form" className="btn btn-primary">Get my free quote</a>
                </div>
            </section>

            <section className="adlp-faq">
                <div className="adlp-section-header">
                    <h2>Frequently Asked Questions</h2>
                </div>
                <div className="adlp-faq-list">
                    {FAQS.map((f, i) => {
                        const isOpen = openFaq === i;
                        return (
                            <div className={`adlp-faq-item${isOpen ? ' is-open' : ''}`} key={f.q}>
                                <button type="button" onClick={() => setOpenFaq(isOpen ? -1 : i)} aria-expanded={isOpen}>
                                    <span>{f.q}</span>
                                    <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                                </button>
                                {isOpen && <div className="adlp-faq-answer"><p>{f.a}</p></div>}
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="adlp-final-cta">
                <h2>Ready to move on your bridging loan?</h2>
                <p>Get a free, no-obligation quote — or call the team directly.</p>
                <div className="adlp-final-cta-actions">
                    <a href="#quote-form" className="btn btn-primary">Get my free quote</a>
                    <a href={PHONE_HREF} className="btn btn-outline">{PHONE}</a>
                </div>
            </section>

            <footer className="adlp-footer">
                <p>Boxx Finance Ltd is registered in Scotland, company number SC905235. Registered office: Atrium Business Centre, North Caldeen Road, Coatbridge ML5 4EF. We are a finance broker and not a lender. Regulated bridging loans are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273), Atrium Business Centre, North Caldeen Road, Coatbridge ML5 4EF.</p>
                <p>
                    We work with a panel of lenders whose particulars will be supplied upon request to find a potentially suitable arrangement for your consideration. Funding is subject to lender criteria, status
                    and terms. Commercial finance is not regulated by the Financial Conduct Authority. Typically we will receive
                    commission from lenders for arranging finance. The amount of commission may vary depending on the
                    lender and product.
                </p>
                <p>&copy; {new Date().getFullYear()} Boxx Finance. <Link to="/privacy-policy">Privacy Policy</Link></p>
            </footer>
        </div>
    );
};

export default AdLandingBridgingLoans;
