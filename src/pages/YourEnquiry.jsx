import React from 'react';
import ApplicationForm from '../components/ApplicationForm';

// Reached via a client's personal chase link (?t=...) after an email/SMS follow-up — see
// ApplicationForm for the shared field set and submission logic.
const YourEnquiry = () => (
    <ApplicationForm
        /* "Application" came out on 2026-11-26 (Mark's call): at this stage nobody has
           applied for anything, and the word implies credit checks and commitment, which
           puts people off answering. The address followed on 2026-12-25: the old
           /progress-your-application is forwarded here (public/.htaccess, and App.jsx for
           links followed inside the site) with its ?t=... intact, because clients still
           hold old links. */
        heroTitle={"A few more details"}
        heroSubtitle="Tell us a bit more about the property and the plan, and we can get you accurate terms."
        seoTitle="Your Enquiry"
        seoDescription="Share a few more details about your property and plans so your Boxx Finance adviser can get you accurate bridging loan terms."
        /* Left as-is: this is the CRM's funding-type label, not visitor-facing copy. */
        fundingTypeLabel="Progress Application (Bridging)"
        enableTokenLookup={true}
        showQuestionsLink={true}
        factFindLayout={true}
    />
);

export default YourEnquiry;
