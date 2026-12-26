import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ResourceHero, FinalCtaBand } from './ResourceHero';
import QuoteForm from '../QuoteForm';
import Faqs from './Faqs';
import KeepReading from './KeepReading';
import QuoteBar from './QuoteBar';
import { TocFold, TocSide } from './TableOfContents';
import { layOutArticle, minutesToRead } from './articleHtml';
import { faqsFromSchema } from '../../lib/faqSchema';
import { loanTypeForPost } from '../../data/loanTypes';
import './ResourcePage.css';

// News carries a full date (it is about a day's events). Guides show month and
// year, so they do not look stale a fortnight after a genuine update.
const formatDate = (dateStr, precise) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', precise
        ? { day: 'numeric', month: 'long', year: 'numeric' }
        : { month: 'long', year: 'numeric' });
};

const Html = ({ html }) => <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;

// Articles, town pages and county pages all render through here.
const ResourcePage = ({
    crumb,
    title,
    heroDescription,
    heroImage,
    service,
    author,              // { name, title, image, bio, email, linkedIn }
    contentHtml,         // null while loading
    faqSchema,
    videoId,
    post,                // the article's index entry, on articles only
    locationSlug,        // town and county pages only
    formPage,            // what the case manager sees as the page it came from
    publishedDate,
    updatedDate,         // only when genuinely rewritten
}) => {
    const loading = !contentHtml;
    const faqs = useMemo(() => faqsFromSchema(faqSchema), [faqSchema]);
    const { first, second, closing, headings } = useMemo(
        () => layOutArticle(contentHtml, faqs.length > 0), [contentHtml, faqs]
    );
    const toc = useMemo(
        () => (faqs.length ? [...headings, { id: 'section-faqs', text: 'Common questions' }] : headings), [headings, faqs]
    );
    const type = post ? loanTypeForPost(post) : null;
    const date = updatedDate || publishedDate;

    return (
        <>
            <ResourceHero crumb={crumb} title={title} description={heroDescription} heroImage={heroImage}>
                {publishedDate && author && (
                    <div className="by">
                        <img src={author.image} alt="" width="48" height="48" />
                        <span>
                            <b>{author.name}</b>
                            {updatedDate ? 'Updated ' : ''}<time dateTime={date}>{formatDate(date, service === 'Latest News')}</time>
                            {!loading && ` · ${minutesToRead(contentHtml)} minute read`}
                        </span>
                    </div>
                )}
            </ResourceHero>

            <div className="in art">
                <TocSide items={toc} />
                <article className="txt">
                    <TocFold items={toc} />
                    {loading ? <div className="resource-skeleton" aria-busy="true" /> : (
                        <div className="blog-post-content">
                            <Html html={first} />
                            <section className="af" id="quote" aria-labelledby="afh">
                                <h2 id="afh">Get your free quote</h2>
                                <p>
                                    It’s free and there’s no obligation.
                                    {type && <> See how we arrange <Link className="link" to={`/bridging-loans/${type.slug}`}>{type.title.replace(/^B/, 'b')}</Link>.</>}
                                </p>
                                <QuoteForm page={formPage} purpose={type && /bridging/i.test(service || '') ? type.purpose : ''} />
                            </section>
                            {second && <Html html={second} />}
                            {faqs.length > 0 && (
                                <>
                                    <h2 id="section-faqs">Common questions</h2>
                                    <div><Faqs items={faqs} /></div>
                                </>
                            )}
                            {closing && <div className="closing"><Html html={closing} /></div>}
                        </div>
                    )}
                    {videoId && (
                        <div className="video-embed">
                            <iframe src={`https://www.youtube.com/embed/${videoId}`} allowFullScreen loading="lazy" title="Related video" />
                        </div>
                    )}
                    {!loading && author && (
                        <div className="who">
                            <img src={author.image} alt={author.name} loading="lazy" />
                            <div>
                                <h3>{post ? `Written by ${author.name}` : author.name}</h3>
                                <p>{author.title}</p>
                                {author.bio && <p className="bio">{author.bio}</p>}
                                <a className="link" href={`mailto:${author.email}`}>Email {author.name}</a>
                                {author.linkedIn && <a className="link" href={author.linkedIn} target="_blank" rel="noopener noreferrer" aria-label={`${author.name} on LinkedIn`}>LinkedIn</a>}
                            </div>
                        </div>
                    )}
                </article>
            </div>

            {!loading && <KeepReading post={post} locationSlug={locationSlug} />}
            <FinalCtaBand ctaTo="#quote" />
            <QuoteBar />
        </>
    );
};

export default ResourcePage;
