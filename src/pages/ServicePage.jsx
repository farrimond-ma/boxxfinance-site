import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { serviceContent } from '../data/services';
import SEO from '../components/SEO';
import BridgingCalculator from '../components/BridgingCalculator';
import LoanTypePicker from '../components/LoanTypePicker';
import QuoteSection from '../components/QuoteSection';
import { EnquirySection } from '../components/EnquiryForm';
import { ResourceHero, FinalCtaBand } from '../components/resource/ResourceHero';
import { TocFold, TocSide } from '../components/resource/TableOfContents';
import { headingId } from '../components/resource/articleHtml';
import GuideSections from '../components/resource/GuideSections';
import Faqs from '../components/resource/Faqs';
import { BRIDGING_GUIDE, GUIDE_UPDATED } from '../data/bridgingGuide';
import { faqSchemaFrom } from '../lib/faqSchema';
import { pickHero } from '../components/resource/heroPool';
import NotFound from './NotFound';
import '../components/resource/ResourcePage.css';

// Bridging and development have their form on the page. Everything else keeps
// its own enquiry page.
const ON_PAGE_FORM = ['bridging-loans', 'development-finance'];
const ctaFor = (slug) => (ON_PAGE_FORM.includes(slug) ? '#quote' : `/chat-about-funding/${slug}`);

const SITE = 'https://boxxfinance.co.uk';
const BRIDGING_URL = `${SITE}/funding-solutions/bridging-loans`;
const bridgingToc = [...BRIDGING_GUIDE.sections.map((s) => ({ id: headingId(s.h), text: s.h })), { id: 'section-faqs', text: 'Common questions' }];
const bridgingSchema = [
    {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: 'Bridging loans',
        alternateName: 'Bridging finance',
        serviceType: 'Bridging loan broker',
        description: 'Short-term loans secured on property, arranged for landlords, homeowners and property investors across the UK.',
        url: BRIDGING_URL,
        areaServed: 'GB',
        provider: { '@type': 'Organization', name: 'Boxx Finance', url: SITE, telephone: '+44 333 006 8311' },
    },
    {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Bridging loans',
        url: BRIDGING_URL,
        dateModified: GUIDE_UPDATED,
        publisher: { '@type': 'Organization', name: 'Boxx Finance', url: SITE },
    },
    faqSchemaFrom(BRIDGING_GUIDE.faqs),
];
const updated = new Date(GUIDE_UPDATED).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const Service = ({ slug, service }) => {
    const isBridging = slug === 'bridging-loans';
    const ctaTo = ctaFor(slug);
    const text = useRef(null);
    const [toc, setToc] = useState(isBridging ? bridgingToc : []);

    // The headings live inside the service's own markup, so the side menu is
    // read from the page once it has rendered.
    useEffect(() => {
        if (!text.current) return;
        setToc([...text.current.querySelectorAll('h3')].map((h) => {
            h.id = headingId(h.textContent);
            return { id: h.id, text: h.textContent };
        }));
    }, []);

    return (
        <>
            <SEO
                title={service.metaTitle || service.title}
                description={service.metaDescription || service.description}
                keywords={service.metaKeywords}
                schema={isBridging ? bridgingSchema : service.schema}
                type="service"
            />
            <ResourceHero
                title={service.title}
                description={service.description}
                heroImage={isBridging ? pickHero(slug) : `/images/hero/service-${slug}.webp`}
                primaryCtaTo={ctaTo}
            />
            {isBridging && <section className="sec"><div className="in"><LoanTypePicker /></div></section>}
            <div className={`in art${isBridging ? ' flush' : ''}`}>
                <TocSide items={toc} ctaTo={ctaTo} />
                <article className="txt">
                    <TocFold items={toc} />
                    {isBridging ? (
                        <>
                            <GuideSections sections={BRIDGING_GUIDE.sections} />
                            <h2 id="section-faqs">Common questions</h2>
                            <div><Faqs items={BRIDGING_GUIDE.faqs} /></div>
                            <p style={{ marginTop: 20 }}>Last updated {updated}.</p>
                        </>
                    ) : (
                        <div className="prose service-text" ref={text}>{service.content}</div>
                    )}
                </article>
            </div>
            {/* Bridging only: the sums model monthly rates and retained or
                rolled-up interest, which would mislead on other products. */}
            {isBridging && <BridgingCalculator />}
            {isBridging && <QuoteSection page="Bridging loans page: /funding-solutions/bridging-loans" />}
            {slug === 'development-finance' && <EnquirySection service="development" />}
            {!ON_PAGE_FORM.includes(slug) && <FinalCtaBand ctaTo={ctaTo} />}
        </>
    );
};

const ServicePage = () => {
    const { slug } = useParams();
    const service = Object.hasOwn(serviceContent, slug) ? serviceContent[slug] : null;
    return service ? <Service key={slug} slug={slug} service={service} /> : <NotFound />;
};

export default ServicePage;
