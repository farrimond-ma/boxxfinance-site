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
import { pickHero } from '../components/resource/heroPool';
import NotFound from './NotFound';
import '../components/resource/ResourcePage.css';

// Bridging and development have their form on the page. Everything else keeps
// its own enquiry page.
const ON_PAGE_FORM = ['bridging-loans', 'development-finance'];
const ctaFor = (slug) => (ON_PAGE_FORM.includes(slug) ? '#quote' : `/chat-about-funding/${slug}`);

const Service = ({ slug, service }) => {
    const isBridging = slug === 'bridging-loans';
    const ctaTo = ctaFor(slug);
    const text = useRef(null);
    const [toc, setToc] = useState([]);

    // The headings live inside the service's own markup, so the side menu is
    // read from the page once it has rendered.
    useEffect(() => {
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
                schema={service.schema}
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
                    <div className="prose service-text" ref={text}>{service.content}</div>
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
