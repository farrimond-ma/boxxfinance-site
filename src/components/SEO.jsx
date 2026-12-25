import React from 'react';

// React 19 natively hoists <title>, <meta> and <link> rendered anywhere in the
// component tree into <head> (and removes them on unmount), so no helmet
// library is needed. JSON-LD <script> tags render in place, which Google
// parses anywhere in the document.
// (react-helmet-async v2 silently rendered nothing under React 19.)

const SITE_URL = 'https://boxxfinance.co.uk';
// The picture shown when a page is shared, unless the page passes its own.
const DEFAULT_OG_IMAGE = `${SITE_URL}/social-card.jpg`;

const SEO = ({
    title,
    description = "Boxx Finance arranges bridging loans for landlords, homeowners and investors across the UK, from a panel of 50+ lenders.",
    keywords,
    name,
    type,
    schema,
    image,
    canonical,
    noIndex = false,
}) => {
    const fullTitle = `${title} | Boxx Finance`;
    const canonicalUrl = canonical
        ? (canonical.startsWith('http') ? canonical : `${SITE_URL}${canonical}`)
        : `${SITE_URL}${typeof window !== 'undefined' ? (window.location.pathname.replace(/\/$/, '') || '/') : '/'}`;
    const ogImage = image
        ? (image.startsWith('http') ? image : `${SITE_URL}${image}`)
        : DEFAULT_OG_IMAGE;

    const keywordsContent = Array.isArray(keywords) ? keywords.join(', ') : keywords;

    return (
        <>
            {/* Standard metadata */}
            <title>{fullTitle}</title>
            <meta name='description' content={description} />
            {noIndex && <meta name='robots' content='noindex, nofollow' />}
            {keywordsContent && <meta name='keywords' content={keywordsContent} />}
            <link rel='canonical' href={canonicalUrl} />

            {/* Open Graph */}
            <meta property="og:type"        content={type || 'website'} />
            <meta property="og:title"       content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:url"         content={canonicalUrl} />
            <meta property="og:image"       content={ogImage} />
            <meta property="og:site_name"   content="Boxx Finance" />

            {/* Twitter */}
            <meta name="twitter:card"        content="summary_large_image" />
            <meta name="twitter:creator"     content={name || "Boxx Finance"} />
            <meta name="twitter:title"       content={fullTitle} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image"       content={ogImage} />

            {/* Schema.org — accepts a single object/string or an array of schemas */}
            {schema && (Array.isArray(schema) ? schema : [schema]).map((s, i) => (
                <script
                    key={i}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: typeof s === 'string' ? s : JSON.stringify(s) }}
                />
            ))}
        </>
    );
};

export default SEO;
