import React from 'react';
import { Link, useParams } from 'react-router-dom';
import SEO from '../components/SEO';
import { ResourceHero } from '../components/resource/ResourceHero';
import { TocFold, TocSide } from '../components/resource/TableOfContents';
import { headingId } from '../components/resource/articleHtml';
import Faqs from '../components/resource/Faqs';
import KeepReading from '../components/resource/KeepReading';
import QuoteSection from '../components/QuoteSection';
import { faqSchemaFrom } from '../lib/faqSchema';
import { loanTypeBySlug } from '../data/loanTypes';
import { DEALS } from '../data/deals';
import NotFound from './NotFound';
import '../components/resource/ResourcePage.css';

const SITE = 'https://boxxfinance.co.uk';

// The text is ours (data/loanTypes.js) and may carry <strong> and <a>.
const Text = ({ as = 'p', html }) => React.createElement(as, { dangerouslySetInnerHTML: { __html: html } });

/** /bridging-loans/<slug>: one page for each reason people borrow. */
const LoanTypePage = () => {
    const { slug } = useParams();
    const type = loanTypeBySlug(slug);
    if (!type) return <NotFound />;

    const url = `${SITE}/bridging-loans/${type.slug}`;
    const toc = [...type.sections.map((s) => ({ id: headingId(s.h), text: s.h })), { id: 'section-faqs', text: 'Common questions' }];
    const schema = [
        {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: type.title,
            serviceType: 'Bridging loan',
            description: type.metaDescription,
            url,
            areaServed: 'GB',
            provider: { '@type': 'Organization', name: 'Boxx Finance', url: SITE },
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Bridging loans', item: `${SITE}/funding-solutions/bridging-loans` },
                { '@type': 'ListItem', position: 2, name: type.name, item: url },
            ],
        },
        faqSchemaFrom(type.faqs),
    ];

    return (
        <>
            <SEO title={type.metaTitle} description={type.metaDescription} image={type.hero} schema={schema} />
            <ResourceHero
                crumb={<><Link to="/funding-solutions/bridging-loans">Bridging loans</Link> &nbsp;/&nbsp; {type.name}</>}
                title={type.title}
                description={type.lead}
                heroImage={type.hero}
            />
            <div className="in art">
                <TocSide items={toc} />
                <article className="txt">
                    <TocFold items={toc} />
                    <div className="prose">
                        {type.sections.map((s) => (
                            <React.Fragment key={s.h}>
                                <h2 id={headingId(s.h)}>{s.h}</h2>
                                {(s.p || []).map((t) => <Text key={t} html={t} />)}
                                {s.ul && <ul>{s.ul.map((t) => <Text key={t} as="li" html={t} />)}</ul>}
                                {s.deals && (
                                    <div className="run run--deals">
                                        {DEALS.filter(([, title]) => s.deals.includes(title)).map(([amount, title, text, days]) => (
                                            <div key={title}><b>{amount}</b><div><strong>{title}</strong><p>{text} Completed in {days}.</p></div></div>
                                        ))}
                                    </div>
                                )}
                                {s.steps && (
                                    <div className="run">
                                        {s.steps.map(([when, what]) => <div key={when}><b>{when}</b><Text as="span" html={what} /></div>)}
                                    </div>
                                )}
                                {(s.after || []).map((t) => <Text key={t} html={t} />)}
                            </React.Fragment>
                        ))}
                    </div>
                    <h2 id="section-faqs">Common questions</h2>
                    <div><Faqs items={type.faqs} /></div>
                </article>
            </div>
            <QuoteSection page={`Bridging loans page: /bridging-loans/${type.slug}`} purpose={type.purpose} />
            <KeepReading guides={type.guides} currentType={type.slug} />
        </>
    );
};

export default LoanTypePage;
