// The one description of Boxx Finance for search engines and AI assistants. Every
// page's structured data points at ORG_ID, so they all describe one company. The
// company details match the footer, which Mark confirmed on 30 December 2026.
import { TEAM } from '../data/team';
import { EMAIL, PHONE_SCHEMA } from './contact';

export const SITE = 'https://boxxfinance.co.uk';
const ORG_ID = `${SITE}/#organization`;

// Short form, for a page that only needs to say "this is from Boxx Finance".
export const ORG_REF = { '@type': 'Organization', '@id': ORG_ID, name: 'Boxx Finance', url: SITE };

// Full form, for the homepage, About us and Contact us.
export const ORGANIZATION = {
    ...ORG_REF,
    legalName: 'Boxx Finance Ltd',
    description: 'UK bridging loan broker, not a lender. Arranges bridging loans for landlords, homeowners and property investors, and development finance.',
    identifier: { '@type': 'PropertyValue', propertyID: 'GB:CRN', value: 'SC905235' },
    logo: `${SITE}/boxx-finance-logo.png`,
    telephone: PHONE_SCHEMA,
    email: EMAIL,
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'Atrium Business Centre, North Caldeen Road',
        addressLocality: 'Coatbridge',
        postalCode: 'ML5 4EF',
        addressCountry: 'GB',
    },
    areaServed: 'GB',
    contactPoint: {
        '@type': 'ContactPoint',
        telephone: PHONE_SCHEMA,
        contactType: 'customer service',
        areaServed: 'GB',
        availableLanguage: 'English',
    },
    // sameAs tells Google "this organisation IS that profile",
    // so it reconciles the entity against LinkedIn and can take
    // the name from there. In Aug 2026 an AI Overview cited the
    // business as "Boxx Commercial Finance" — the LinkedIn page
    // name, not the name used anywhere on this site.
    //
    // Fixing that means renaming the LinkedIn page; no schema
    // change here can override the profile it points at. Do not
    // add "Boxx Commercial Finance" as an alternateName to paper
    // over it — that tells Google the wrong name is legitimate.
    sameAs: ['https://www.linkedin.com/company/boxx-commercial-finance'],
    // NACFB membership, approved 25 Nov 2026 (member 39886). Stated here
    // because it is the only machine-readable record of it: the NACFB's own
    // member directory sits behind a login (checked 3 Dec 2026), so there is
    // no public page naming Boxx that a crawler or an AI assistant could find.
    // identifier carries the membership number so the claim is checkable.
    memberOf: {
        '@type': 'Organization',
        name: 'National Association of Commercial Finance Brokers',
        alternateName: 'NACFB',
        url: 'https://nacfb.org',
        identifier: { '@type': 'PropertyValue', propertyID: 'NACFB membership number', value: '39886' },
    },
};

/** The id of a person's entry on the About us page. */
export const personAnchor = (name) => name.toLowerCase().replace(/[^a-z]+/g, '-');

/** A team member, or just the name for anyone who isn't on the About us page. */
export const personSchema = (name) => {
    const person = TEAM.find((p) => p.name === name);
    if (!person) return { '@type': 'Person', name };
    const url = `${SITE}/about-us#${personAnchor(name)}`;
    return {
        '@type': 'Person',
        '@id': url,
        name,
        url,
        jobTitle: person.title,
        image: `${SITE}${person.image}`,
        worksFor: ORG_REF,
        ...(person.linkedIn && { sameAs: [person.linkedIn] }),
    };
};

/** items: [name, path] pairs, top level first. */
export const breadcrumbSchema = (items) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
});
