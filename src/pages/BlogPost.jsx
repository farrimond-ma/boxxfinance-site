import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import blogPosts from '../data/blogIndex.json';
import SEO from '../components/SEO';
import { ORG_REF, SITE, breadcrumbSchema, personSchema } from '../lib/schema';
import ResourcePage from '../components/resource/ResourcePage';
import ResourceHero from '../components/resource/ResourceHero';
import { heroForPost } from '../components/resource/heroPool';
import { publishedAtOf } from '../data/postDates';

const AUTHORS = {
    'Mark Higgins': {
        title: 'Managing Director',
        image: '/images/mark-higgins-400.webp',
        bio: 'Mark helps landlords and homeowners across the UK with bridging loans, whether they need to stop a repossession, refinance or buy a property. He leads our client relationships and handles the more complex cases.',
        email: 'mark@boxxfinance.co.uk',
        linkedIn: 'https://www.linkedin.com/in/mark-higgins-05ab363b2/',
    },
    'Tara Jameson': {
        title: 'Commercial Finance and Bridging Loans Specialist',
        image: '/images/tara-jameson.webp',
        bio: 'Tara specialises in bridging loans, helping property investors and growing businesses find a suitable lender from a panel of 50+.',
        email: 'tara@boxxfinance.co.uk',
        linkedIn: 'https://www.linkedin.com/in/commercial-funding/',
    },
};

// Keyed by the post's service. Event names are what appear in Meta Events Manager.
const PIXEL_EVENT_BY_SERVICE = {
    'Landlord Guides': 'LandlordGuideView',
    'Bridging Finance': 'BridgingArticleView',
};

const BlogPost = () => {
    const { slug } = useParams();

    const normalisedSlug = decodeURIComponent(String(slug || ''))
        .trim()
        .replace(/^\/+|\/+$/g, '')
        .toLowerCase();

    const publishedPosts = blogPosts.filter((post) => post && post.status === 'published');
    const post = publishedPosts.find((p) => {
        const postSlug = String(p.slug || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
        return postSlug === normalisedSlug;
    });

    // Article body + structured data live in a per-slug file fetched on demand.
    const [fullPost, setFullPost] = useState(null);
    useEffect(() => {
        if (!post) return undefined;
        let cancelled = false;
        setFullPost(null);
        fetch(`/content/insights/${encodeURIComponent(post.slug)}.json`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => { if (!cancelled) setFullPost(data); })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [post && post.slug]);

    // Meta Pixel custom events per content stream, so Meta can build separate
    // retargeting audiences ("read a landlord guide", "read a bridging article")
    // without a hand-kept list of URLs. Skipped in automated browsers: the build's
    // Puppeteer prerender visits every page, and those visits are not people.
    useEffect(() => {
        if (!post || typeof window.fbq !== 'function' || navigator.webdriver) return;
        const event = PIXEL_EVENT_BY_SERVICE[post.service];
        if (event) window.fbq('trackCustom', event, { content_name: post.slug, content_category: post.service });
    }, [post && post.slug]);

    if (!post) {
        return (
            <>
                <SEO title="Article Not Found" description="The requested article could not be found." noIndex={true} />
                <ResourceHero plain title="Article Not Found" description="It may have moved or been taken down." primaryCtaTo="/insights" ctaLabel="See all articles" />
            </>
        );
    }

    const authorData = AUTHORS[post.author] || AUTHORS['Mark Higgins'];
    // Shared with the /insights cards, so a card always matches its article.
    const heroImage = heroForPost(post);
    const isBridging = /bridging/i.test(post.service || '');

    const articleSchema = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.metaTitle || post.title,
        description: fullPost?.excerpt || post.metaDescription || post.excerpt || '',
        // Matches DEFAULT_OG_IMAGE in SEO.jsx — header_bg.png was a retired
        // stock photo still being served to Google as an article image.
        image: heroImage ? (heroImage.startsWith('http') ? heroImage : `${SITE}${heroImage}`) : `${SITE}/social-card.jpg`,
        // Real publication time where known — post.date is the SCHEDULED date
        // for the bridging pipeline and can run days early (see postDates.js).
        datePublished: publishedAtOf(post) || '',
        // Real last-modified date where the post has genuinely been rewritten
        // (updatedAt is set by regenerate-thin-posts.js). Previously this
        // mirrored datePublished, so ~49 substantially rewritten posts were
        // telling Google they had never been touched — understating freshness
        // on the whole evergreen library.
        dateModified: post.updatedAt || post.date || '',
        author: personSchema(post.author || 'Mark Higgins'),
        publisher: { ...ORG_REF, logo: { '@type': 'ImageObject', url: `${SITE}/boxx-finance-logo.png` } },
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE}/insights/${post.slug}` },
    };

    const crumbs = breadcrumbSchema([['Guides', '/insights'], [post.title, `/insights/${post.slug}`]]);

    const heroDescription = post.metaDescription || post.excerpt || '';

    return (
        <>
            <SEO
                title={post.metaTitle || post.title}
                description={post.metaDescription || post.excerpt}
                keywords={fullPost?.keywords}
                schema={fullPost && fullPost.schema ? [articleSchema, crumbs, fullPost.schema] : [articleSchema, crumbs]}
                type="article"
                canonical={`/insights/${post.slug}`}
                image={heroImage}
            />
            <ResourcePage
                crumb={<><Link to="/insights">Guides</Link> &nbsp;/&nbsp; {isBridging ? <Link to="/funding-solutions/bridging-loans">Bridging loans</Link> : post.service}</>}
                title={post.title}
                heroDescription={heroDescription}
                heroImage={heroImage}
                service={post.service}
                author={{ name: post.author || 'Mark Higgins', ...authorData }}
                contentHtml={fullPost ? (fullPost.content || '<p>No article content found.</p>') : null}
                faqSchema={fullPost && fullPost.schema && fullPost.schema['@type'] === 'FAQPage' ? fullPost.schema : null}
                videoId={post.videoId}
                publishedDate={publishedAtOf(post)}
                updatedDate={post.updatedAt}
                post={fullPost ? { ...post, ...fullPost } : post}
                formPage={`Article: /insights/${post.slug}`}
            />
        </>
    );
};

export default BlogPost;
