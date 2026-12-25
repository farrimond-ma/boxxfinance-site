import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import QuoteSection from '../components/QuoteSection';
import { ResourceHero } from '../components/resource/ResourceHero';
import { TEAM } from '../data/team';
import '../components/resource/ResourcePage.css';

const schema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Boxx Finance',
    url: 'https://boxxfinance.co.uk/about-us',
    mainEntity: {
        '@type': 'Organization',
        name: 'Boxx Finance',
        url: 'https://boxxfinance.co.uk',
        employee: TEAM.map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.title })),
    },
};

const AboutUs = () => (
    <>
        <SEO
            title="About Boxx Finance"
            description="Meet the people at Boxx Finance. We’re a broker in Coatbridge arranging bridging loans across the UK, with 50+ lenders on our panel."
            schema={schema}
        />
        <ResourceHero
            title="About Boxx Finance"
            description="We arrange bridging loans for property buyers, landlords and developers across the UK."
            heroImage="/images/hero/home-red-brick-terraces.webp"
        />
        <div className="in art single">
            <article className="txt">
                <div className="prose">
                    <p>Our directors spent years watching people lose deals and pay too much because their funding didn’t fit. We set up Boxx Finance to change that.</p>
                    <h2>More than one lender to choose from</h2>
                    <p>We’re a broker, not a lender. There are more than 50 lenders on our panel, from high street banks to specialist and private lenders. We look for the ones that suit your property and your plans.</p>
                    <h2>We ask how you’ll repay first</h2>
                    <p>Before we approach a lender, we talk through the property, your deadline and how the loan will be repaid. That way your application goes to lenders who are likely to say yes.</p>
                    <h2>Who we work with</h2>
                    <p>Homeowners, landlords, property investors, developers and business owners. Bridging loans start at £50,000. We also arrange <Link to="/funding-solutions/development-finance">development finance</Link>.</p>
                    <h2>Based in Scotland, working across the UK</h2>
                    <p>Our office is in Coatbridge and we arrange loans <Link to="/locations">all over the UK</Link>.</p>
                </div>
                <div className="nacfb">
                    <img src="/images/nacfb-member.webp" alt="NACFB" width="420" height="101" />
                    Member of the National Association of Commercial Finance Brokers, number 39886
                </div>
                <h2 id="team">The team</h2>
                {TEAM.map((p) => (
                    <div className="who" key={p.name}>
                        <img src={p.image} alt={p.name} loading="lazy" />
                        <div>
                            <h3>{p.name}</h3>
                            <p>{p.title}</p>
                            {p.bio && <p className="bio">{p.bio}</p>}
                            <a className="link" href={`mailto:${p.email}`}>Email {p.name}</a>
                            {p.linkedIn && <a className="link" href={p.linkedIn} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on LinkedIn`}>LinkedIn</a>}
                        </div>
                    </div>
                ))}
            </article>
        </div>
        <QuoteSection page="About us" />
    </>
);

export default AboutUs;
