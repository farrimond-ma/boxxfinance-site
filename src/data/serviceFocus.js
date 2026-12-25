// Which services the site promotes, kept out of services.jsx so that file
// exports only its content object (react-refresh objects to a JSX module
// exporting loose constants).

// The two services the business actually sells (decided 2026-11-26). Was six until
// then: buy-to-let refinance, bad credit mortgages, second charge and secured loans
// came out. Their pages stay live and in the sitemap, but since December 2026 nothing
// on the site links to them (see src/lib/focus.js for articles and locations).
// Everything the site *promotes* is driven off this list — the homepage grid,
// the funding-solutions grid, the "you may also need" cards — so narrowing
// the focus is one edit here rather than six edits across components.
export const FOCUS_SERVICES = [
    'bridging-loans',
    'development-finance',
];

// Where an enquiry from a de-listed service should now land. All of them point
// at secured loans: it is the broadest of the six, and each de-listed product
// is at root "an owner or business raising money", which secured borrowing
// answers. Used by serviceCtaTo so the CTAs on the ~76 existing blog and
// location pages written for those services feed a focus service instead.
export const RETIRED_SERVICE_CTA = 'bridging-loans';
