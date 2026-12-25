import React from 'react';
import { Link } from 'react-router-dom';
import blogIndex from '../../data/blogIndex.json';
import locationIndex from '../../data/locationIndex.json';
import { countyForTown } from '../../data/townCounties';
import { LOAN_TYPES, loanTypeForText } from '../../data/loanTypes';
import { isLinked } from '../../lib/focus';
import { heroForPost, mobileHero } from './heroPool';

const slugFromUrl = (url = '') => url.replace(/\/+$/, '').split('/').pop();
const published = blogIndex.filter((p) => p && p.status === 'published' && isLinked(p));
const bySlug = new Map(published.map((p) => [p.slug, p]));
const places = new Map(locationIndex.filter((p) => p && p.status === 'published' && isLinked(p)).map((p) => [p.slug, p]));
const newest = [...published].sort((a, b) => new Date(b.date) - new Date(a.date));
const isBridging = (p) => /bridging/i.test(p.service || '');
const POPULAR = ['london', 'birmingham', 'bristol', 'manchester', 'leeds', 'glasgow', 'edinburgh', 'cardiff'];

// Guides for a page that has no related list of its own (locations, counties):
// one on each loan type, chosen by the page so every location doesn't repeat
// the same three.
const guidesFor = (key) => {
    const n = [...String(key)].reduce((a, c) => a + c.charCodeAt(0), 0);
    return [0, 1, 2].map((i) => {
        const type = LOAN_TYPES[(n + i * 2) % LOAN_TYPES.length];
        return bySlug.get(type.guides[n % type.guides.length]);
    });
};

const townsNear = (slug) => {
    const here = places.get(slug);
    const county = here && countyForTown(here.location);
    if (!county) return [];
    return [...places.values()].filter((p) => p.slug !== slug && isBridging(p) && countyForTown(p.location) === county).slice(0, 10);
};

/**
 * Cards for the closest related guides, then plain links to more guides, the
 * loan-type pages and nearby locations. `post` on articles, `locationSlug` on
 * locations and counties, `guides` (slugs) on the loan-type pages.
 */
const KeepReading = ({ post, locationSlug, guides, currentType }) => {
    const chosen = guides
        ? guides.map((s) => bySlug.get(s))
        : post
            ? (post.relatedBlogUrls || []).map((u) => bySlug.get(slugFromUrl(u)))
            : guidesFor(locationSlug);
    const cards = [...new Set(chosen.filter((p) => p && p.slug !== post?.slug))].slice(0, 3);
    if (cards.length < 3) {
        newest.filter((p) => isBridging(p) && p.slug !== post?.slug && !cards.includes(p)).slice(0, 3 - cards.length).forEach((p) => cards.push(p));
    }

    const extra = guides ? chosen.filter((p) => p && !cards.includes(p)) : [];
    if (post) {
        // More on the same loan type first, then the newest in the same section.
        const type = loanTypeForText(`${post.title} ${post.slug}`);
        const more = [
            ...(type ? type.guides.map((s) => bySlug.get(s)) : []),
            ...newest.filter((p) => p.service === post.service),
        ];
        more.forEach((p) => {
            if (p && p.slug !== post.slug && !cards.includes(p) && !extra.includes(p) && extra.length < 6) extra.push(p);
        });
    }

    let locations = [];
    if (post) locations = (post.relatedLocationUrls || []).map((u) => places.get(slugFromUrl(u))).filter(Boolean);
    else if (locationSlug) locations = townsNear(locationSlug);
    if (locations.length === 0) {
        locations = POPULAR.map((c) => places.get(`bridging-loans-${c}`)).filter((p) => p && p.slug !== locationSlug);
    }

    return (
        <section className="sec pale">
            <div className="in">
                <h2>Keep reading</h2>
                <div className="more">
                    {cards.map((r) => (
                        <Link key={r.slug} to={`/insights/${r.slug}`}>
                            <img src={mobileHero(heroForPost(r)) || '/images/hero/home-brick-homes-800.webp'} alt="" loading="lazy" />
                            <h3>{r.title}</h3>
                        </Link>
                    ))}
                </div>
                <div className={extra.length > 0 ? 'link-cols' : 'link-cols link-cols--two'}>
                    {extra.length > 0 && (
                        <div>
                            <h3>More guides</h3>
                            <ul>
                                {extra.map((g) => <li key={g.slug}><Link to={`/insights/${g.slug}`}>{g.title}</Link></li>)}
                            </ul>
                        </div>
                    )}
                    <div>
                        <h3>Bridging loans for</h3>
                        <ul>
                            {LOAN_TYPES.filter((t) => t.slug !== currentType).map((t) => <li key={t.slug}><Link to={`/bridging-loans/${t.slug}`}>{t.name}</Link></li>)}
                        </ul>
                    </div>
                    <div>
                        <h3>{locationSlug && locations.length ? 'Nearby and popular areas' : 'Areas we cover'}</h3>
                        <ul>
                            {locations.map((p) => <li key={p.slug}><Link to={`/locations/${p.slug}`}>{isBridging(p) ? p.location : (p.title || '').split('|')[0].trim()}</Link></li>)}
                            <li><Link className="all" to="/locations">All locations</Link></li>
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default KeepReading;
