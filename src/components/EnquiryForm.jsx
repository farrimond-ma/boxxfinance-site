import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from './SEO';
import { AMOUNT_BANDS } from './AmountBandSelect';
import QuoteSection from './QuoteSection';
import { ResourceHero } from './resource/ResourceHero';
import { BELOW_MINIMUM_BAND, CRM_INTAKE_KEY, CRM_INTAKE_URL, GOOGLE_SCRIPT_URL, bandForCrm, referralCode } from '../lib/enquiry';
import { PHONE, PHONE_HREF } from '../lib/contact';
import './resource/ResourcePage.css';

/**
 * Two-service enquiry form: /bridging-enquiry, /development-finance-enquiry and
 * the foot of the development finance page. Looks the same as QuoteForm.
 *
 * Shape borrowed from the Polished Insurance quote form, which works: ask for as
 * little as possible, then let the visitor choose what happens next rather than
 * forcing a long form on everyone.
 *
 *   Step 1  Amount + name + phone + email. Posted to the Sheet immediately, so a
 *           drop-out at the choice below is still a lead staff can see.
 *   Step 2  The choice: have an adviser call, or answer more questions now.
 *   Step 3  The deal questions, all optional, service-specific.
 *
 * The CRM is posted ONCE, at the end of whichever path the visitor takes, because
 * intake.php INSERTs a new application on every call (no dedupe) — posting at both
 * step 1 and step 3 would create two applications for one person.
 *
 * Deliberately NOT the fact find at /progress-your-application. That page mirrors
 * the CRM's Fact Find tab and is used for repossession cases and chase links;
 * Mark's instruction was to leave it alone. This form maps onto intake.php's own
 * columns instead, so neither the CRM nor the Fact Find needs changing.
 */

// Our wording → the answers the CRM accepts. intake.php drops anything it does
// not recognise, so what has no match here is written into the notes instead.
const SECURITY = { Residential: 'Residential', 'Buy to let': 'Residential', HMO: 'Residential', 'Semi-commercial': 'Semi-commercial', Commercial: 'Commercial', Land: 'Land' };
const PURPOSE_TYPE = { Purchase: 'Purchase', 'Auction purchase': 'Purchase', 'Refinance an existing bridge': 'Refinance', 'Stopping a repossession': 'Refinance' };
const CHARGE = { 'No, it is owned outright': '1st charge', 'Yes, I need a first charge loan to repay it': '1st charge', 'Yes, I need a second charge behind it': '2nd charge' };
const ADVERSE = { No: 'no', 'Some, historic': 'yes', 'Yes, recent': 'yes' };
// intake.php only understands the Facebook form's phrases for timing, and turns
// these three into "ASAP", "2-4 weeks" and "No particular rush".
const SPEED = {
    'As soon as possible': 'In the next 10 days', 'Within 2 weeks': 'In the next 10 days', 'Within a month': '10-30 days',
    '1 to 3 months': 'Not in the next 30 days', 'Just researching': 'Not in the next 30 days',
};
const digits = (v) => v.replace(/[^0-9]/g, '');

const SERVICES = {
    bridging: {
        label: 'Bridging Loan',
        seoTitle: 'Bridging Loan Enquiry',
        seoDescription: 'Tell us what you need and a bridging specialist will come back to you with realistic terms.',
        heroTitle: 'Get a bridging loan quote',
        heroSubtitle: 'Four quick questions, then you choose what happens next. It’s free and there’s no obligation.',
        amountLabel: 'How much do you need to borrow?',
    },
    development: {
        label: 'Development Finance',
        seoTitle: 'Development Finance Enquiry',
        seoDescription: 'Tell us about your scheme and a development finance specialist will come back to you with realistic terms.',
        heroTitle: 'Get a development finance quote',
        heroSubtitle: 'Four quick questions, then you choose what happens next. It’s free and there’s no obligation.',
        amountLabel: 'How much funding do you need?',
    },
};

const BLANK = {
    amount: '', contactName: '', phone: '', email: '',
    // Bridging
    purposeType: '', propertyType: '', securityAddress: '', securityValue: '',
    purchasePrice: '', chargeType: '', existingLoan: '', speed: '',
    exitStrategy: '', exitNotes: '', applicantType: '', adverseCredit: '',
    // Development
    schemeType: '', planningStatus: '', gdv: '', buildCosts: '', units: '', experience: '',
};

const Field = ({ label, name, value, onChange, type = 'text', placeholder, options, required, hint, full, autoComplete }) => (
    <label className={full ? 'full' : undefined}>{label}
        {options ? (
            <select name={name} value={value} onChange={onChange} required={required}>
                <option value="">Please choose</option>
                {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
            </select>
        ) : (
            <input type={type} name={name} placeholder={placeholder} value={value} onChange={onChange} required={required} autoComplete={autoComplete} />
        )}
        {hint && <small>{hint}</small>}
    </label>
);

/** The photo and the form. */
export const EnquirySection = ({ service, title, text }) => {
    const cfg = SERVICES[service];
    const isBridging = service === 'bridging';
    const top = useRef(null);

    const [step, setStep] = useState(1);
    const [data, setData] = useState(BLANK);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(null); // 'call' | 'details'

    const isBelowMinimum = isBridging && data.amount === BELOW_MINIMUM_BAND;
    const change = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') e.target.setCustomValidity('');
        setData((d) => ({ ...d, [name]: value }));
    };
    // Each step can be a different height, so bring its start back into view.
    const toTop = () => requestAnimationFrame(() => {
        const y = top.current?.getBoundingClientRect().top;
        if (y < 90) window.scrollBy(0, y - 90); // clear of the sticky menu
    });

    const postSheet = async (stage) => {
        const p = new URLSearchParams();
        p.append('source', `${cfg.label} Enquiry (${stage})`);
        p.append('name', data.contactName);
        p.append('email', data.email);
        p.append('phone', data.phone);
        p.append('funding_amount', data.amount);
        p.append('funding_type', cfg.label);
        p.append('funding_purpose', [
            isBelowMinimum && 'Below £50,000 bridging minimum — routed to the assistant, not sent to CRM',
            data.purposeType && `Purpose: ${data.purposeType}`,
            data.schemeType && `Scheme: ${data.schemeType}`,
            data.planningStatus && `Planning: ${data.planningStatus}`,
            data.gdv && `GDV: ${data.gdv}`,
            data.buildCosts && `Build costs: ${data.buildCosts}`,
            data.units && `Units: ${data.units}`,
            data.securityAddress && `Property: ${data.securityAddress}`,
            data.securityValue && `Value: ${data.securityValue}`,
            data.purchasePrice && `Purchase price: ${data.purchasePrice}`,
            data.chargeType && `Charge: ${data.chargeType}`,
            data.existingLoan && `Existing borrowing: ${data.existingLoan}`,
            data.speed && `Needed: ${data.speed}`,
            data.exitStrategy && `Exit: ${data.exitStrategy}${data.exitNotes ? ` (${data.exitNotes})` : ''}`,
            data.applicantType && `Borrower: ${data.applicantType}`,
            data.experience && `Experience: ${data.experience}`,
            data.adverseCredit && `Adverse credit: ${data.adverseCredit}`,
        ].filter(Boolean).join(' | '));
        const ref = referralCode();
        if (ref) p.append('referral_code', ref);
        await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST', mode: 'no-cors',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: p.toString(),
        });
    };

    // Maps onto intake.php's own columns wherever one exists, so nothing has to change in
    // the CRM or its Fact Find tab. Anything without a column goes into notes as readable
    // text rather than being dropped.
    const postCrm = () => {
        if (isBelowMinimum) return;
        const p = new URLSearchParams();
        p.append('intake_key', CRM_INTAKE_KEY);
        p.append('full_name', data.contactName);
        p.append('client_email', data.email);
        p.append('client_phone', data.phone);
        // loan_amount_band holds the CRM's own band strings and is reported on alongside ad
        // leads, so only the bridging form (which uses AmountBandSelect) may write to it.
        // Development amounts are free text, so they go to the numeric column instead.
        if (isBridging) Object.entries(bandForCrm(data.amount)).forEach(([k, v]) => p.append(k, v));
        else p.append('loan_amount_required', digits(data.amount));
        p.append('source', 'Website form');
        // Always sent. Left blank, the CRM records "Clear mortgage and charges, then sell
        // the property" and treats the client as facing repossession.
        p.append('loan_purpose', data.purposeType || (isBridging ? 'Bridging loan' : ['Development finance', data.schemeType].filter(Boolean).join(': ')));
        p.append('repossession_threat', data.purposeType === 'Stopping a repossession' ? 'yes' : 'no');
        if (PURPOSE_TYPE[data.purposeType]) p.append('loan_purpose_type', PURPOSE_TYPE[data.purposeType]);
        if (SECURITY[data.propertyType]) p.append('security_type', SECURITY[data.propertyType]);
        if (data.securityAddress) p.append('security_address', data.securityAddress.slice(0, 255));
        if (data.securityValue) p.append('security_value', digits(data.securityValue));
        if (data.purchasePrice) p.append('purchase_price', digits(data.purchasePrice));
        if (CHARGE[data.chargeType]) p.append('charge_type', CHARGE[data.chargeType]);
        if (data.existingLoan) p.append('existing_loan_outstanding', digits(data.existingLoan));
        if (SPEED[data.speed]) p.append('speed_required', SPEED[data.speed]);
        if (ADVERSE[data.adverseCredit]) p.append('adverse_credit', ADVERSE[data.adverseCredit]);
        if (ADVERSE[data.adverseCredit] === 'yes') p.append('adverse_credit_details', data.adverseCredit);
        if (data.experience) p.append('investment_experience', data.experience);
        // exit_strategy only accepts refinance/sale/other; anything else is dropped at the CRM.
        if (data.exitStrategy) p.append('exit_strategy', data.exitStrategy.toLowerCase());
        if (data.exitNotes) p.append('exit_strategy_notes', data.exitNotes);
        if (!isBridging) {
            const summary = [
                data.schemeType && `Scheme: ${data.schemeType}`,
                data.planningStatus && `Planning: ${data.planningStatus}`,
                data.gdv && `GDV: ${data.gdv}`,
                data.buildCosts && `Build costs: ${data.buildCosts}`,
                data.units && `Units: ${data.units}`,
            ].filter(Boolean).join(' | ').slice(0, 1000);
            if (summary) p.append('project_summary', summary);
        }
        const ref = referralCode();
        const landing = typeof window !== 'undefined' ? sessionStorage.getItem('boxx_landing_page') : '';
        if (landing) p.append('landing_page', landing);
        const cameFrom = sessionStorage.getItem('boxx_referrer');
        if (cameFrom) p.append('referrer', cameFrom);
        p.append('notes', [
            `Web enquiry: ${cfg.label}`,
            step === 2 ? 'Asked for a call back' : 'Completed the detail questions',
            data.propertyType && `Property: ${data.propertyType}`,
            data.chargeType && `Existing mortgage: ${data.chargeType}`,
            data.speed && `Needed: ${data.speed}`,
            data.applicantType && `Borrower: ${data.applicantType}`,
            data.adverseCredit === 'Not sure' && 'Credit issues: not sure',
            ref && `Referral: ${ref}`,
        ].filter(Boolean).join(' | '));
        // Best-effort: the Sheet already holds the lead, so a CRM failure never blocks the
        // thank-you screen.
        fetch(CRM_INTAKE_URL, {
            method: 'POST', mode: 'no-cors',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: p.toString(),
        }).catch(() => {});
    };

    const submitStep1 = async (e) => {
        e.preventDefault();
        const phone = e.currentTarget.elements.phone;
        if (digits(data.phone).length < 10) {
            phone.setCustomValidity('Please enter a full UK phone number.');
            phone.reportValidity();
            return;
        }
        // Hidden field that only a bot fills in: look successful, send nothing.
        if (e.currentTarget.elements.website.value) { setDone('call'); return; }
        setBusy(true); setError('');
        try {
            await postSheet('brief');
            setStep(2);
            toTop();
        } catch {
            setError(`That didn’t send. Please try again, or ring us on ${PHONE}.`);
        } finally {
            setBusy(false);
        }
    };

    const finish = async (mode) => {
        setBusy(true); setError('');
        try {
            if (mode === 'details') await postSheet('detail');
            postCrm();
            // Meta optimises towards whatever is reported as a Lead, so an enquiry the panel
            // cannot place is deliberately not counted.
            if (!isBelowMinimum && typeof window.fbq === 'function') window.fbq('track', 'Lead');
            setDone(mode);
            toTop();
        } catch {
            setError(`That didn’t send. Please try again, or ring us on ${PHONE}.`);
        } finally {
            setBusy(false);
        }
    };

    const errorNote = error && <p className="full warn" role="alert">{error}</p>;

    let body;
    if (done) {
        body = (
            <div className="qf qf-done" role="status">
                <h3>Thanks{data.contactName.trim() ? `, ${data.contactName.trim().split(/\s+/)[0]}` : ''}. We’ve got your details.</h3>
                <p>
                    {done === 'call'
                        ? 'One of the team will ring you to talk it through.'
                        : 'We’ll go through what you’ve sent and ring you to talk about terms.'}{' '}
                    If it’s urgent, ring us on <a className="link" href={PHONE_HREF}>{PHONE}</a>.
                </p>
            </div>
        );
    } else if (step === 1) {
        body = (
            <form className="qf" onSubmit={submitStep1}>
                <Field full label={cfg.amountLabel} name="amount" value={data.amount} onChange={change} required
                    options={isBridging ? AMOUNT_BANDS : undefined} placeholder="e.g. £750,000" />
                {isBelowMinimum && (
                    <p className="note full">
                        Bridging lenders on our panel start at £50,000. Not sure how much you need? Ring us on{' '}
                        <a className="link" href={PHONE_HREF}>{PHONE}</a>.
                    </p>
                )}
                <Field full label="Full name" name="contactName" autoComplete="name" value={data.contactName} onChange={change} required />
                <Field label="Phone" name="phone" type="tel" autoComplete="tel" value={data.phone} onChange={change} required />
                <Field label="Email" name="email" type="email" autoComplete="email" value={data.email} onChange={change} required />
                <div className="trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
                <button type="submit" className="b full" disabled={busy}>{busy ? 'Sending…' : 'Continue'}</button>
                {errorNote}
                <p className="full fine">
                    We’ll use your details to deal with your enquiry. See our <Link className="link" to="/privacy-policy">privacy policy</Link>.
                </p>
            </form>
        );
    } else if (step === 2) {
        body = (
            <div className="qf">
                <div className="full">
                    <h3>Thanks. What would you like to do next?</h3>
                    <p>We’ve got your details. A few more answers now means we can talk about realistic terms when we ring.</p>
                </div>
                <button type="button" className="b full" onClick={() => { setStep(3); toTop(); }}>Answer a few more questions</button>
                <button type="button" className="b k full" onClick={() => finish('call')} disabled={busy}>{busy ? 'Sending…' : 'Just ring me'}</button>
                {errorNote}
                <p className="full fine">The extra questions take about two minutes, and you can skip any you’re not sure about.</p>
            </div>
        );
    } else {
        body = (
            <form className="qf" onSubmit={(e) => { e.preventDefault(); finish('details'); }}>
                <div className="full">
                    <h3>{isBridging ? 'About the property' : 'About the project'}</h3>
                    <p>Answer what you know and leave the rest.</p>
                </div>
                {isBridging ? (
                    <>
                        <Field label="What is the loan for?" name="purposeType" value={data.purposeType} onChange={change}
                            options={['Purchase', 'Auction purchase', 'Refinance an existing bridge', 'Raising capital', 'Refurbishment', 'Stopping a repossession', 'Something else']} />
                        <Field label="Property type" name="propertyType" value={data.propertyType} onChange={change}
                            options={['Residential', 'Buy to let', 'HMO', 'Semi-commercial', 'Commercial', 'Land', 'Other']} />
                        <Field label="Property address or area" name="securityAddress" value={data.securityAddress} onChange={change}
                            placeholder="e.g. Glasgow G1, or the full address" />
                        <Field label="Property value" name="securityValue" value={data.securityValue} onChange={change} placeholder="e.g. £450,000" />
                        <Field label="Purchase price, if you are buying" name="purchasePrice" value={data.purchasePrice} onChange={change} placeholder="e.g. £400,000" />
                        <Field label="Is there a mortgage on it already?" name="chargeType" value={data.chargeType} onChange={change}
                            options={['No, it is owned outright', 'Yes, I need a first charge loan to repay it', 'Yes, I need a second charge behind it']} />
                        <Field label="Roughly how much is outstanding?" name="existingLoan" value={data.existingLoan} onChange={change} placeholder="e.g. £120,000" />
                        <Field label="When do you need the money?" name="speed" value={data.speed} onChange={change}
                            options={['As soon as possible', 'Within 2 weeks', 'Within a month', '1 to 3 months', 'Just researching']} />
                        <Field label="How will the loan be repaid?" name="exitStrategy" value={data.exitStrategy} onChange={change}
                            options={['Sale', 'Refinance', 'Other']} hint="Lenders call this the exit. It matters more than almost anything else." />
                        <Field label="Anything to add about the exit?" name="exitNotes" value={data.exitNotes} onChange={change}
                            placeholder="e.g. selling another property, refinancing onto a buy to let" />
                        <Field label="Who is borrowing?" name="applicantType" value={data.applicantType} onChange={change}
                            options={['An individual', 'A limited company or SPV', 'A partnership or trust', 'Not decided yet']} />
                        <Field label="Any credit issues we should know about?" name="adverseCredit" value={data.adverseCredit} onChange={change}
                            options={['No', 'Some, historic', 'Yes, recent', 'Not sure']}
                            hint="It rarely stops a bridging loan. Knowing early means we go to the right lender." />
                    </>
                ) : (
                    <>
                        <Field label="What kind of scheme is it?" name="schemeType" value={data.schemeType} onChange={change}
                            options={['Ground-up development', 'Conversion', 'Permitted development', 'Heavy refurbishment', 'Part-built or stalled site', 'Something else']} />
                        <Field label="Site address or area" name="securityAddress" value={data.securityAddress} onChange={change}
                            placeholder="e.g. Glasgow G1, or the full address" />
                        <Field label="Planning status" name="planningStatus" value={data.planningStatus} onChange={change}
                            options={['Full planning granted', 'Outline planning granted', 'Application submitted', 'No planning yet', 'Permitted development rights']} />
                        <Field label="Purchase price or current site value" name="purchasePrice" value={data.purchasePrice} onChange={change} placeholder="e.g. £400,000" />
                        <Field label="Expected value once finished (GDV)" name="gdv" value={data.gdv} onChange={change} placeholder="e.g. £1,600,000" />
                        <Field label="Estimated build costs" name="buildCosts" value={data.buildCosts} onChange={change} placeholder="e.g. £750,000" />
                        <Field label="How many units?" name="units" value={data.units} onChange={change} placeholder="e.g. 6 flats" />
                        <Field label="Schemes completed before" name="experience" value={data.experience} onChange={change}
                            options={['This is my first', '1 to 2', '3 to 5', 'More than 5']}
                            hint="Lenders price experience heavily, so it is worth saying." />
                        <Field label="When do you need the funding?" name="speed" value={data.speed} onChange={change}
                            options={['As soon as possible', 'Within a month', '1 to 3 months', 'Just researching']} />
                        <Field label="How will the facility be repaid?" name="exitStrategy" value={data.exitStrategy} onChange={change}
                            options={['Sale', 'Refinance', 'Other']} />
                        <Field full label="Who is borrowing?" name="applicantType" value={data.applicantType} onChange={change}
                            options={['An individual', 'A limited company or SPV', 'A partnership or trust', 'Not decided yet']} />
                    </>
                )}
                <button type="submit" className="b full" disabled={busy}>{busy ? 'Sending…' : 'Send my enquiry'}</button>
                {errorNote}
            </form>
        );
    }

    return (
        <QuoteSection title={title} text={text}>
            <div className="qstep" ref={top}>{body}</div>
        </QuoteSection>
    );
};

const EnquiryForm = ({ service }) => {
    const cfg = SERVICES[service];
    return (
        <>
            {/* Conversion page, not a search landing page: the service pages rank for
                these terms and shouldn't compete with a form. */}
            <SEO title={cfg.seoTitle} description={cfg.seoDescription} image="/social-card.jpg" noIndex={true} />
            <ResourceHero plain title={cfg.heroTitle} description={cfg.heroSubtitle} showActions={false} />
            <EnquirySection service={service} title="What happens next" text="One of the team will ring you to talk it through. If it’s urgent, ring us." />
        </>
    );
};

export default EnquiryForm;
