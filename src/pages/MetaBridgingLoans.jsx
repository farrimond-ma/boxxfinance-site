import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import './AdLandingBridgingLoans.css';

/**
 * Landing page for Meta (Facebook/Instagram) ads — the replacement for Facebook Instant Forms.
 * Asks only for contact details plus a REQUIRED choice: a call first, or the questionnaire link.
 * The CRM uses that choice to pick the welcome text (see send_new_lead_welcome_sms() in the CRM's
 * lib.php): call-first leads get "we'll ring you" and no link; link leads get their link straight
 * away by text and email.
 *
 * Campaign tracking comes from the ad's own URL: set these as URL parameters in Ads Manager and
 * Meta fills them in per ad — utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}.
 * They're read from the first page of the visit (boxx_landing_page, set in App.jsx), so they
 * survive even if the visitor clicks around before submitting.
 *
 * Outside the site Layout on purpose, like /ads/bridging-loans: paid traffic gets one job to do.
 */

const CRM_INTAKE_URL = 'https://crm.boxxfinance.co.uk/intake.php';
const CRM_INTAKE_KEY = '83cb574fb096ff8c62df4e117ac969a5f601c1ec43d5e91f'; // must match the CRM's config.php 'intake_key'
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwF7_EU1ekXaviBoRU_Xay1P4uzAhIm7t_Ded9j73jh9B_fpObwNdspWtSji8YLrpHFag/exec';

const TRUST_BULLETS = [
    'Funding from £50,000+',
    'Panel of lenders',
    'Terms up to 24 months',
    'Specialist bridging broker',
];

const STEPS = [
    { n: '01', title: 'Send your details', text: 'Your name, phone and email. That is all we need to get started.' },
    { n: '02', title: 'Choose how to start', text: 'Take a short questionnaire in your own time, or have one of our advisers call you first.' },
    { n: '03', title: 'We find your terms', text: 'We take your case to the right lenders and come back with options and a clear explanation.' },
];

const FAQS = [
    { q: 'What happens after I send my details?', a: 'If you choose the questionnaire, we text and email you a secure link straight away. It takes about 5 minutes and saves as you go. If you choose a call, one of our advisers rings you, usually the same working day.' },
    { q: 'How quickly can a bridging loan be arranged?', a: 'In some cases, funding can complete within 7 to 14 days, subject to valuation and legal process.' },
    { q: 'Is a bridging loan regulated?', a: 'It depends on the property. Loans secured on a home you or a family member live in are regulated; bridging for investment or commercial property is typically unregulated. We arrange both.' },
    { q: 'Is there any obligation?', a: 'No. Sending your details just lets us look at your options. You decide whether to go ahead.' },
];

// Meta's dynamic URL parameters, from the first URL of this visit.
function adTracking() {
    if (typeof window === 'undefined') return {};
    const first = sessionStorage.getItem('boxx_landing_page') || window.location.href;
    let params;
    try { params = new URL(first).searchParams; } catch { params = new URLSearchParams(window.location.search); }
    return {
        campaign_name: params.get('utm_campaign') || '',
        adset_name: params.get('utm_term') || '',
        ad_name: params.get('utm_content') || '',
        landing_page: first,
        referrer: sessionStorage.getItem('boxx_referrer') || '',
    };
}

const MetaBridgingLoans = () => {
    const [form, setForm] = useState({ name: '', phone: '', email: '', preference: '', consent: false, website: '' });
    const [status, setStatus] = useState('idle'); // idle | sending | done | error
    const [choiceError, setChoiceError] = useState(false);
    const [openFaq, setOpenFaq] = useState(0);

    const onChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
        if (name === 'preference') setChoiceError(false);
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        // The radios are also `required`, but not every mobile browser shows that message for a
        // radio group, so say it plainly too.
        if (form.preference !== 'call' && form.preference !== 'link') { setChoiceError(true); return; }
        // Hidden field only a bot fills in: look successful, send nothing.
        if (form.website) { setStatus('done'); return; }

        setStatus('sending');
        const track = adTracking();
        try {
            const crm = new URLSearchParams();
            crm.append('intake_key', CRM_INTAKE_KEY);
            crm.append('full_name', form.name);
            crm.append('email', form.email);
            crm.append('phone', form.phone);
            crm.append('source', 'Meta landing page');
            crm.append('contact_preference', form.preference);
            Object.entries(track).forEach(([k, v]) => { if (v) crm.append(k, v); });
            await fetch(CRM_INTAKE_URL, {
                method: 'POST',
                mode: 'no-cors', // simple form post, same as the site's other lead forms
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: crm.toString(),
            });

            // Backup copy in the Google Sheet, best-effort — the CRM is the real destination.
            const sheet = new URLSearchParams();
            sheet.append('name', form.name);
            sheet.append('email', form.email);
            sheet.append('phone', form.phone);
            sheet.append('funding_type', 'Bridging Loan (Meta landing page)');
            sheet.append('funding_purpose', `Asked for: ${form.preference === 'call' ? 'a call first' : 'the questionnaire link'}${track.campaign_name ? ' | Campaign: ' + track.campaign_name : ''}`);
            fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: sheet.toString(),
            }).catch(() => {});

            if (typeof window.fbq === 'function') window.fbq('track', 'Lead');
            setStatus('done');
        } catch {
            setStatus('error');
        }
    };

    return (
        <div className="adlp">
            <SEO
                title="Bridging Loans | Get Your Quote | Boxx Finance"
                description="Fast bridging finance from a panel of lenders. Send your details and choose a quick call or a short questionnaire in your own time."
                noIndex={true}
            />

            <header className="adlp-header">
                <Link to="/" className="adlp-logo">
                    <img src="/logo_gold.png" alt="Boxx Finance" />
                </Link>
            </header>

            <section className="adlp-hero has-hero-image" style={{
                '--hero-image': 'url("/images/hero/bridging-5.webp")',
                '--hero-image-mobile': 'url("/images/hero/bridging-5-800.webp")',
            }}>
                <div className="adlp-hero-inner">
                    <div className="adlp-hero-copy">
                        <h1>Bridging Loans, <span className="text-highlight">Without the Long Forms</span></h1>
                        <p className="adlp-hero-lead">
                            We only ask for your contact details up front. Then choose how you'd like to start:
                            a quick call with an adviser, or a short questionnaire you can do in your own time.
                        </p>
                        <ul className="adlp-bullets">
                            {TRUST_BULLETS.map((b) => (
                                <li key={b}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    {b}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="adlp-form-card" id="quote-form">
                        {status === 'done' ? (
                            <div className="adlp-thanks">
                                {form.preference === 'call' ? (
                                    <>
                                        <h3>Thanks, we'll call you.</h3>
                                        <p>One of our advisers will ring you, usually the same working day. We've sent you a text to confirm.</p>
                                    </>
                                ) : (
                                    <>
                                        <h3>Thanks, check your phone.</h3>
                                        <p>We've texted and emailed you a secure link to your questionnaire. It takes about 5 minutes and saves as you go.</p>
                                    </>
                                )}
                                <p>Need to speak to someone now? <a href="tel:01236702070">01236 702070</a></p>
                            </div>
                        ) : (
                            <form onSubmit={onSubmit}>
                                <h2>Get your bridging loan quote</h2>
                                <p className="adlp-form-sub">Just your contact details for now. Free and no obligation.</p>
                                <label>Full name
                                    <input name="name" required autoComplete="name" value={form.name} onChange={onChange} />
                                </label>
                                <label>Mobile number
                                    <input name="phone" type="tel" required autoComplete="tel" value={form.phone} onChange={onChange} />
                                </label>
                                <label>Email
                                    <input name="email" type="email" required autoComplete="email" value={form.email} onChange={onChange} />
                                </label>

                                <fieldset style={{ border: 0, padding: 0, margin: '6px 0 0' }}>
                                    <legend style={{ fontWeight: 600, marginBottom: 6 }}>How would you like to start?</legend>
                                    <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontWeight: 'normal', marginBottom: 8 }}>
                                        <input type="radio" name="preference" value="link" required checked={form.preference === 'link'} onChange={onChange} style={{ width: 'auto', marginTop: 4 }} />
                                        <span><strong>Send me the questionnaire link</strong><br /><small>Arrives by text and email straight away. Takes about 5 minutes.</small></span>
                                    </label>
                                    <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontWeight: 'normal' }}>
                                        <input type="radio" name="preference" value="call" required checked={form.preference === 'call'} onChange={onChange} style={{ width: 'auto', marginTop: 4 }} />
                                        <span><strong>I'd prefer a call first</strong><br /><small>An adviser rings you to talk it through. No questionnaire for now.</small></span>
                                    </label>
                                    {choiceError && <p className="adlp-error" style={{ marginTop: 6 }}>Please choose how you'd like to start.</p>}
                                </fieldset>

                                {/* Honeypot: hidden from people, filled in by bots. */}
                                <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
                                    <label>Website<input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={onChange} /></label>
                                </div>

                                <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontWeight: 'normal', fontSize: 13, marginTop: 8 }}>
                                    <input type="checkbox" name="consent" required checked={form.consent} onChange={onChange} style={{ width: 'auto', marginTop: 3 }} />
                                    <span>I agree to Boxx Finance contacting me about my enquiry, and I have read the <Link to="/privacy-policy">privacy policy</Link>.</span>
                                </label>

                                <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
                                    {status === 'sending' ? 'Sending…' : 'Get my quote'}
                                </button>
                                {status === 'error' && <p className="adlp-error">Something went wrong — call <a href="tel:01236702070">01236 702070</a> instead.</p>}
                            </form>
                        )}
                    </div>
                </div>
            </section>

            <section className="adlp-steps">
                <div className="adlp-section-header">
                    <h2>How It Works</h2>
                </div>
                <div className="adlp-steps-grid">
                    {STEPS.map((s) => (
                        <div className="adlp-step" key={s.n}>
                            <span className="adlp-step-n">{s.n}</span>
                            <h3>{s.title}</h3>
                            <p>{s.text}</p>
                        </div>
                    ))}
                </div>
                <div className="adlp-steps-cta">
                    <a href="#quote-form" className="btn btn-primary">Get my quote</a>
                </div>
            </section>

            <section className="adlp-faq">
                <div className="adlp-section-header">
                    <h2>Frequently Asked Questions</h2>
                </div>
                <div className="adlp-faq-list">
                    {FAQS.map((f, i) => {
                        const isOpen = openFaq === i;
                        return (
                            <div className={`adlp-faq-item${isOpen ? ' is-open' : ''}`} key={f.q}>
                                <button type="button" onClick={() => setOpenFaq(isOpen ? -1 : i)} aria-expanded={isOpen}>
                                    <span>{f.q}</span>
                                    <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                                </button>
                                {isOpen && <div className="adlp-faq-answer"><p>{f.a}</p></div>}
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="adlp-final-cta">
                <h2>Ready to look at your options?</h2>
                <p>Send your details, or call the team directly.</p>
                <div className="adlp-final-cta-actions">
                    <a href="#quote-form" className="btn btn-primary">Get my quote</a>
                    <a href="tel:01236702070" className="btn btn-outline">01236 702070</a>
                </div>
            </section>

            <footer className="adlp-footer">
                <p>Boxx Finance Ltd is registered in Scotland, company number SC905235. Registered office: Atrium Business Centre, North Caldeen Road, Coatbridge ML5 4EF. We are a finance broker and not a lender. Regulated bridging loans are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273), Atrium Business Centre, North Caldeen Road, Coatbridge ML5 4EF.</p>
                <p>
                    We work with a panel of lenders whose particulars will be supplied upon request to find a potentially suitable arrangement for your consideration. Funding is subject to lender criteria, status
                    and terms. Commercial finance is not regulated by the Financial Conduct Authority. Typically we will receive
                    commission from lenders for arranging finance. The amount of commission may vary depending on the
                    lender and product.
                </p>
                <p>
                    For regulated business we act as appointed representatives of Cornerstone Finance Group Ltd.
                    Cornerstone Finance Group Ltd is authorised and regulated by The Financial Conduct Authority No.767202.
                </p>
                <p>&copy; {new Date().getFullYear()} Boxx Finance. <Link to="/privacy-policy">Privacy Policy</Link></p>
            </footer>
        </div>
    );
};

export default MetaBridgingLoans;
