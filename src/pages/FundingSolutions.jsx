import React from 'react';
import { Link } from 'react-router-dom';
import { serviceContent } from '../data/services';
import { FOCUS_SERVICES } from '../data/serviceFocus';
import SEO from '../components/SEO';
import LoanTypePicker from '../components/LoanTypePicker';
import Faqs from '../components/resource/Faqs';
import { ResourceHero, FinalCtaBand } from '../components/resource/ResourceHero';
import { faqSchemaFrom } from '../lib/faqSchema';
import '../components/resource/ResourcePage.css';

const DESCRIPTION = 'Bridging loans and development finance arranged by a UK broker with 50+ lenders on its panel. See what each one is for and get a free quote.';

const FAQS = [
    ['What types of finance does Boxx Finance arrange?', 'We specialise in bridging loans and development finance.'],
    ['How do I know which type of funding is right for me?', 'It depends on what the money is for, what you can offer as security and how quickly you need it. Bridging loans suit short-term property purchases. Development finance is for building or major conversion work. If you’re not sure, ring us and we’ll tell you.'],
    ['What is the difference between a bridging loan and development finance?', 'A bridging loan is a short-term loan secured on a property, often used to buy before selling or to complete an auction purchase. Development finance is for building projects. It is paid out in stages as the work progresses, and the lender looks at what the finished scheme will be worth.'],
    ['Can I get funding with bad credit?', 'Often, yes. Many of the lenders on our panel are more flexible than high street banks, and missed payments or a CCJ don’t automatically rule you out. The security and how you’ll repay matter most. We’ll be honest about what is achievable.'],
    ['How quickly can you arrange funding?', 'Some bridging loans complete within 7 to 14 days, subject to the valuation and legal work. Having your accounts, bank statements and property details ready is the best way to save time.'],
];

const schema = [
    {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Funding solutions from Boxx Finance',
        description: DESCRIPTION,
        url: 'https://boxxfinance.co.uk/funding-solutions',
        mainEntity: {
            '@type': 'ItemList',
            itemListElement: FOCUS_SERVICES.map((slug, i) => ({
                '@type': 'ListItem', position: i + 1, name: serviceContent[slug].title,
                url: `https://boxxfinance.co.uk/funding-solutions/${slug}`,
            })),
        },
    },
    faqSchemaFrom(FAQS),
];

const FundingSolutions = () => (
    <>
        <SEO title="Bridging Loans and Development Finance" description={DESCRIPTION} schema={schema} />
        <ResourceHero
            title="How we can fund it"
            description="We’re a broker, not a lender. Tell us what you’re trying to do and we’ll find a loan that suits it."
            heroImage="/images/hero/home-modern-estate.webp"
            primaryCtaTo="/bridging-loan-quote"
        />
        <section className="sec">
            <div className="in">
                <ul className="svc">
                    {FOCUS_SERVICES.map((slug) => (
                        <li key={slug}>
                            <h2>{serviceContent[slug].title}</h2>
                            <p>{serviceContent[slug].description}</p>
                            <Link className="b" to={`/funding-solutions/${slug}`}>{serviceContent[slug].title}</Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
        <section className="sec flush"><div className="in"><LoanTypePicker heading="Bridging loans by purpose" /></div></section>
        <section className="sec"><div className="in faq"><h2>Common questions</h2><div><Faqs items={FAQS} /></div></div></section>
        <FinalCtaBand title="Not sure which one you need?" />
    </>
);

export default FundingSolutions;
