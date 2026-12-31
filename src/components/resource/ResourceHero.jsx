import React from 'react';
import { Link } from 'react-router-dom';
import { PHONE, PHONE_HREF } from '../../lib/contact';
import { mobileHero } from './heroPool';

// Hyphenated words are kept on one line in titles ("28-day" never splits).
const holdHyphens = (title) =>
    typeof title !== 'string' ? title : title.split(/(\s+)/).map((w, i) => (/\S-\S/.test(w) && w.length < 16 ? <span key={i}>{w}</span> : w));

export const heroVars = (heroImage) => (heroImage ? {
    '--hero-image': `url("${heroImage}")`,
    '--hero-image-mobile': `url("${mobileHero(heroImage)}")`,
} : undefined);

// The full-screen photo at the top of every page. `plain` swaps the photo for a
// short dark band, for form and legal pages.
export const ResourceHero = ({ crumb, title, description, heroImage, primaryCtaTo = '#quote', ctaLabel = 'Get my free quote', showActions = true, plain = false, photoCredit, children }) => (
    <section className={`top${plain ? ' plain' : ''}`} style={plain ? undefined : heroVars(heroImage)}>
        <div className="in">
            {crumb && <p className="crumb">{crumb}</p>}
            <h1 className={typeof title === 'string' && title.length > 70 ? 'long' : undefined}>{holdHyphens(title)}</h1>
            {description && <p className="lead">{description}</p>}
            {showActions && (
                <div className="act">
                    {primaryCtaTo.startsWith('#')
                        ? <a className="b" href={primaryCtaTo}>{ctaLabel}</a>
                        : <Link className="b" to={primaryCtaTo}>{ctaLabel}</Link>}
                    <a className="b o" href={PHONE_HREF} aria-label={`Ring ${PHONE}`}>{PHONE}</a>
                </div>
            )}
            {children}
            {photoCredit && (
                <p className="credit">
                    Photo: <a href={photoCredit.source} target="_blank" rel="nofollow noopener noreferrer">{photoCredit.by}</a>
                    {photoCredit.licence && <>, {photoCredit.licenceUrl
                        ? <a href={photoCredit.licenceUrl} target="_blank" rel="nofollow noopener noreferrer">{photoCredit.licence}</a>
                        : photoCredit.licence}</>}
                </p>
            )}
        </div>
    </section>
);

export const FinalCtaBand = ({ ctaTo = '/bridging-loan-quote', title = 'Ready to talk it through?' }) => (
    <section className="end">
        <div className="in">
            <div>
                <h2>{title}</h2>
                <p>Ring <a href={PHONE_HREF}>{PHONE}</a> or send us your details.</p>
            </div>
            {ctaTo.startsWith('#')
                ? <a className="b w" href={ctaTo}>Get my free quote</a>
                : <Link className="b w" to={ctaTo}>Get my free quote</Link>}
        </div>
    </section>
);

export default ResourceHero;
