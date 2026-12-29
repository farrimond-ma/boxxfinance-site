import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import PersonLinks from '../components/PersonLinks';
import LoanTypePicker from '../components/LoanTypePicker';
import BridgingCalculator from '../components/BridgingCalculator';
import QuoteSection from '../components/QuoteSection';
import Faqs from '../components/resource/Faqs';
import { HOME_FAQS, homeFaqSchema } from '../data/homeFaqs';
import { heroForPost, mobileHero } from '../components/resource/heroPool';
import ARTICLES from '../data/homeArticles.json';
import { DEALS } from '../data/deals';
import { TEAM } from '../data/team';
import { PHONE_SCHEMA } from '../lib/contact';

// Sources for these figures: 0.45% Octopus Real Estate regulated bridging, £30m
// West One Loans (lender pages); £50,000 is our own practical minimum and
// matches the quote form, which sends anything smaller elsewhere.
const FIGURES = [
    ['From 0.45%', 'a month on qualifying bridging'],
    ['£50,000 to £30m', 'across our lender panel'],
    ['3 to 24 months', 'typical bridging terms'],
];

const STEPS = [
    ['Tell us what you need', 'Ring us or fill in the form. A rough idea of the property, amount and deadline is enough.'],
    ['We search our lenders', 'We look for lenders that suit your property, your timescale and how you’ll repay.'],
    ['You choose, we arrange it', 'If you’re happy with the terms, we handle the application with the lender for you.'],
];

// Each guide shows its article's photo, unless a card before it already has that one.
const GUIDES = ARTICLES.reduce((cards, a) => {
    const options = [heroForPost(a), a.heroImage, '/images/hero/home-brick-homes.webp', '/images/hero/bridging-1.webp'];
    const image = options.find((src) => src && !cards.some((c) => c.image === src));
    return [...cards, { ...a, image }];
}, []);

const Home = () => {
    return (
        <>
            <SEO
                title="Bridging Loans & Development Finance UK"
                description="Fast bridging loans and development finance from a panel of lenders, for UK property purchases, auctions, chain breaks, refurbishment, ground-up schemes and stopping repossessions."
                keywords="bridging loans UK, development finance UK, auction finance, refurbishment finance, stop repossession bridging loan, specialist finance broker"
                schema={[
                    {
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        "name": "Boxx Finance",
                        "legalName": "Boxx Finance Ltd",
                        "identifier": {
                            "@type": "PropertyValue",
                            "propertyID": "GB:CRN",
                            "value": "SC905235"
                        },
                        "url": "https://boxxfinance.co.uk",
                        "logo": "https://boxxfinance.co.uk/boxx-finance-logo.png",
                        "contactPoint": {
                            "@type": "ContactPoint",
                            "telephone": PHONE_SCHEMA,
                            "contactType": "customer service",
                            "areaServed": "GB",
                            "availableLanguage": "English"
                        },
                        // sameAs tells Google "this organisation IS that profile",
                        // so it reconciles the entity against LinkedIn and can take
                        // the name from there. In Aug 2026 an AI Overview cited the
                        // business as "Boxx Commercial Finance" — the LinkedIn page
                        // name, not the name used anywhere on this site.
                        //
                        // Fixing that means renaming the LinkedIn page; no schema
                        // change here can override the profile it points at. Do not
                        // add "Boxx Commercial Finance" as an alternateName to paper
                        // over it — that tells Google the wrong name is legitimate.
                        "sameAs": [
                            "https://www.linkedin.com/company/boxx-commercial-finance"
                        ],
                        // NACFB membership, approved 25 Nov 2026 (member 39886). Stated here
                        // because it is the only machine-readable record of it: the NACFB's own
                        // member directory sits behind a login (checked 3 Dec 2026), so there is
                        // no public page naming Boxx that a crawler or an AI assistant could find.
                        // identifier carries the membership number so the claim is checkable.
                        "memberOf": {
                            "@type": "Organization",
                            "name": "National Association of Commercial Finance Brokers",
                            "alternateName": "NACFB",
                            "url": "https://nacfb.org",
                            "identifier": {
                                "@type": "PropertyValue",
                                "propertyID": "NACFB membership number",
                                "value": "39886"
                            }
                        }
                    },
                    {
                        "@context": "https://schema.org",
                        "@type": "WebSite",
                        "name": "Boxx Finance",
                        "url": "https://boxxfinance.co.uk"
                    },
                    // FAQPage built from the same source as the visible
                    // accordion below, so the two can never disagree.
                    homeFaqSchema
                ]}
            />

            <section className="hero" style={{ '--hero-image': 'url("/images/hero/home-dusk.webp")', '--hero-image-mobile': 'url("/images/hero/home-dusk-800.webp")' }}>
                <div className="copy">
                    <h1>Bridging loans for landlords and homeowners</h1>
                    <p>Tell us about the property and when you need the money. We’ll search our panel of 50+ lenders for a loan that fits.</p>
                    <div className="act">
                        <a className="b" href="#quote">Get my free quote</a>
                        <a className="b o" href="#calculator">Work out the cost</a>
                    </div>
                </div>
            </section>

            <section className="sec"><div className="in"><LoanTypePicker /></div></section>

            <section className="sec flush" id="rates">
                <div className="in">
                    <h2>Bridging loan rates and terms</h2>
                    <div className="figs">
                        {FIGURES.map(([figure, label]) => <dl key={figure}><dt>{figure}</dt><dd>{label}</dd></dl>)}
                        <small>Indicative only. The rate and terms you are offered depend on the property, the loan to value, your circumstances and the lender, and are subject to status.</small>
                    </div>
                </div>
            </section>

            <section className="sec flush">
                <div className="in">
                    <h2>How it works</h2>
                    <ol className="steps">
                        {STEPS.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}
                    </ol>
                </div>
            </section>

            <BridgingCalculator />

            <section className="sec" id="case-studies">
                <div className="in">
                    <h2>Recent loans we’ve arranged</h2>
                    <ul className="deals">
                        {DEALS.map(([amount, title, text, days]) => (
                            <li key={title}>
                                <b>{amount}</b>
                                <div><h3>{title}</h3><p>{text}</p></div>
                                <div><strong>{days}</strong><span>to complete</span></div>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section className="sec flush" id="about">
                <div className="in team">
                    <div className="intro">
                        <h2>Speak to our team</h2>
                        <p>We’re based in Coatbridge and arrange loans across the UK.</p>
                        <Link className="link" to="/about-us">More about us</Link>
                        <div className="nacfb"><img src="/images/nacfb-member.webp" alt="NACFB" width="420" height="101" />Independent broker, member 39886</div>
                    </div>
                    {TEAM.filter((p) => p.home).map((p) => (
                        <div key={p.name}>
                            <img className="p" src={p.image} alt={p.name} loading="lazy" />
                            <h3>{p.name}</h3>
                            <p>{p.title}</p>
                            <PersonLinks name={p.name} email={p.email} linkedIn={p.linkedIn} />
                        </div>
                    ))}
                </div>
            </section>

            <section className="sec flush" id="guides">
                <div className="in">
                    <h2>Latest bridging loan guides</h2>
                    <div className="more">
                        {GUIDES.map((a) => (
                            <Link key={a.slug} to={`/insights/${a.slug}`}>
                                <img src={mobileHero(a.image)} alt="" loading="lazy" />
                                <h3>{a.title}</h3>
                            </Link>
                        ))}
                    </div>
                    <p className="more-all"><Link className="link" to="/insights">See all guides</Link></p>
                </div>
            </section>

            <section className="sec flush" id="faq">
                <div className="in faq">
                    <h2>Common questions</h2>
                    <div><Faqs items={HOME_FAQS.map(({ q, a }) => [q, a])} /></div>
                </div>
            </section>

            <span id="contact" />
            <QuoteSection page="Homepage" />
        </>
    );
};

export default Home;
