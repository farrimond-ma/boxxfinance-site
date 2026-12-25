// One copy of where enquiries go and how the shared quote form's answers map
// onto the CRM. Field names and accepted values follow the CRM's intake.php.

// Every enquiry also lands in this Google Sheet, as a backup to the CRM.
export const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwF7_EU1ekXaviBoRU_Xay1P4uzAhIm7t_Ded9j73jh9B_fpObwNdspWtSji8YLrpHFag/exec';
export const CRM_INTAKE_URL = 'https://crm.boxxfinance.co.uk/intake.php';
export const CRM_INTAKE_KEY = '83cb574fb096ff8c62df4e117ac969a5f601c1ec43d5e91f'; // must match the CRM's config.php 'intake_key'

// Below this the panel has nothing to place, so it is recorded in the Sheet only.
export const BELOW_MINIMUM_BAND = '0-49,999';

// The CRM's "Purpose" dropdown only accepts Purchase or Refinance, so an answer
// that could be either is left for the case manager to set.
export const PURPOSES = {
    'Buying at auction': { type: 'Purchase' },
    'Refurbishment': {},
    'Broken chain': { type: 'Purchase' },
    'Buying a rental property': { type: 'Purchase' },
    'Probate': {},
    'Stopping a repossession': { type: 'Refinance', repossession: true },
    'Refinancing': { type: 'Refinance' },
    'Building or converting': {},
    'Something else': {},
};

// The CRM does not recognise the website's band wording, so the lowest figure in
// the band is sent too. That figure decides who the case is assigned to.
const BANDS = {
    '50,000-99,999': ['£50,000 to £99,999', 50000],
    '100,000-249,999': ['£100,000 to £249,999', 100000],
    '250,000+': ['£250,000 or more', 250000],
};

export const bandForCrm = (band) => {
    const b = BANDS[band];
    return b ? { loan_amount_band: b[0], loan_amount_required: b[1] } : {};
};

const session = (key) => {
    try { return sessionStorage.getItem(key) || ''; } catch { return ''; }
};

export const referralCode = () =>
    session('boxx_ref') || new URLSearchParams(window.location.search).get('ref') || '';

/** What the CRM receives, or null when the amount is below the minimum. */
export function enquiryForCrm({ purpose, amount, name, phone, email }, page) {
    const why = PURPOSES[purpose];
    if (!BANDS[amount] || !why) return null;
    const ref = referralCode();
    const out = {
        source: 'Website form',
        full_name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        ...bandForCrm(amount),
        // Always sent: left blank, the CRM writes "Clear mortgage and charges, then sell the property".
        loan_purpose: purpose,
        loan_purpose_type: why.type || '',
        // Always sent: left blank, the CRM treats the client as facing repossession.
        repossession_threat: why.repossession ? 'yes' : 'no',
        notes: `Web enquiry from: ${page}${ref ? ` | Referral: ${ref}` : ''}`,
        landing_page: session('boxx_landing_page'),
        referrer: session('boxx_referrer'),
    };
    Object.keys(out).forEach((k) => { if (out[k] === '') delete out[k]; });
    return out;
}

export function postForm(url, fields) {
    return fetch(url, {
        method: 'POST',
        mode: 'no-cors', // only allows a simple form post, so no JSON
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
    });
}

/** Sends one enquiry to the CRM and the backup Sheet. Throws only if neither was reached. */
export async function sendEnquiry(answers, page) {
    const crm = enquiryForCrm(answers, page);
    const ref = referralCode();
    const sheet = {
        source: 'Website form',
        name: answers.name.trim(),
        email: answers.email.trim(),
        phone: answers.phone.trim(),
        funding_amount: answers.amount,
        funding_type: 'Bridging Loan',
        funding_purpose: [
            answers.purpose,
            `From: ${page}`,
            !crm && 'Below the £50,000 bridging minimum, not sent to the CRM',
        ].filter(Boolean).join(' | '),
        ...(ref ? { referral_code: ref } : {}),
    };
    const sends = [postForm(GOOGLE_SCRIPT_URL, sheet)];
    if (crm) sends.push(postForm(CRM_INTAKE_URL, { intake_key: CRM_INTAKE_KEY, ...crm }));
    const results = await Promise.allSettled(sends);
    if (results.every((r) => r.status === 'rejected')) throw new Error('Enquiry could not be sent');
    // Meta optimises towards whatever is reported as a Lead, so an enquiry the
    // panel cannot place is not counted.
    if (crm && typeof window.fbq === 'function') window.fbq('track', 'Lead');
    return { sentToCrm: Boolean(crm) };
}
