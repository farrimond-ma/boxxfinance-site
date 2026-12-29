import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import AddressLookup from '../components/AddressLookup';
import { ResourceHero } from '../components/resource/ResourceHero';
import { CRM_INTAKE_KEY, CRM_INTAKE_URL, GOOGLE_SCRIPT_URL, postForm, referralCode } from '../lib/enquiry';
import { PHONE, PHONE_HREF } from '../lib/contact';
import {
    MIN_LOAN, PURPOSES, STEPS, answersAsText, forCrm, hintOf, labelOf, liveAnswers, pounds, problem, showAnswer, visible,
} from '../lib/bridgingQuestions';
import './TellUsWhatYouNeed.css';

/**
 * /tell-us-what-you-need: one form for every kind of bridging enquiry. The questions, and
 * what makes each one appear, are in lib/bridgingQuestions.js.
 *
 * The backup Sheet gets the contact details as soon as they are given, so someone who stops
 * part way can still be rung. The CRM is sent the enquiry ONCE, at the end, because
 * intake.php opens a new case on every call.
 */
const REVIEW = STEPS.length;

// Anywhere but the real website (a preview on this computer) nothing is sent.
const isLive = () => /(^|\.)boxxfinance\.co\.uk$/.test(window.location.hostname);
const send = (url, fields) => (isLive() ? postForm(url, fields) : Promise.resolve(console.info('Preview, not sent:', url, fields)));
const stored = (key) => { try { return sessionStorage.getItem(key) || ''; } catch { return ''; } };

const toSheet = (a, stage) => {
    const ref = referralCode();
    return send(GOOGLE_SCRIPT_URL, {
        source: `Tell us what you need (${stage})`,
        name: a.name, email: a.email, phone: a.phone,
        funding_amount: a.amount ? String(pounds(a.amount)) : '',
        funding_type: 'Bridging Loan',
        funding_purpose: stage === 'started' ? PURPOSES[a.purpose] : answersAsText(a).slice(0, 6000),
        ...(ref ? { referral_code: ref } : {}),
    });
};

const Question = ({ q, a, set, error }) => {
    const id = `q-${q.id}`;
    const hint = hintOf(q, a);
    const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
    const value = a[q.id] || '';
    const label = <>{labelOf(q, a)}{q.optional && <span className="opt"> (optional)</span>}</>;
    const after = (
        <>
            {hint && <small id={`${id}-hint`}>{hint}</small>}
            {error && <p className="err" id={`${id}-error`}>{error}</p>}
        </>
    );

    if (q.type === 'choice') {
        const options = q.options.map((o) => (Array.isArray(o) ? o : [o, o]));
        return (
            <fieldset className={`q${options.length > 7 ? ' cards' : ''}`} id={id} aria-describedby={describedBy}>
                <legend className={q.hideLabel ? 'sr' : undefined}>{label}</legend>
                <div className="opts">
                    {options.map(([v, text]) => (
                        <label key={v} className={value === v ? 'on' : undefined}>
                            <input type="radio" name={q.id} value={v} checked={value === v} onChange={() => set(q.id, v)} />{text}
                        </label>
                    ))}
                </div>
                {after}
            </fieldset>
        );
    }
    const shared = { id, value, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, autoComplete: q.autoComplete || 'off', onChange: (e) => set(q.id, e.target.value) };
    let input;
    if (q.type === 'address') input = <AddressLookup id={id} value={value} onChange={(v) => set(q.id, v)} invalid={Boolean(error)} describedBy={describedBy} />;
    else if (q.type === 'long') input = <textarea rows={3} maxLength={1000} {...shared} />;
    else if (q.type === 'money') {
        input = (
            <span className="gbp"><i aria-hidden="true">£</i>
                <input type="text" inputMode="numeric" maxLength={14} {...shared}
                    onBlur={() => { const n = pounds(value); if (n !== null) set(q.id, n.toLocaleString('en-GB')); }} />
            </span>
        );
    } else input = <input type={q.type === 'number' ? 'text' : q.type} inputMode={q.type === 'number' ? 'numeric' : undefined} maxLength={q.type === 'date' ? undefined : 150} {...shared} />;
    return (
        <div className={`q${['money', 'date', 'number'].includes(q.type) ? ' short' : ''}`}>
            <label htmlFor={id}>{label}</label>
            {input}
            {after}
        </div>
    );
};

const TellUsWhatYouNeed = () => {
    const [all, setAll] = useState({});
    const [step, setStep] = useState(0);
    const [errors, setErrors] = useState({});
    const [editing, setEditing] = useState(false); // came back from the check page
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const [done, setDone] = useState(false);
    const top = useRef(null);
    const trap = useRef(null);
    const started = useRef(false);
    const moved = useRef(false);

    const a = useMemo(() => liveAnswers(all), [all]);
    const set = (id, v) => {
        setAll((d) => ({ ...d, [id]: v }));
        setErrors((e) => ({ ...e, [id]: '' }));
    };

    // Each step is a different height: bring its heading back into view and focus.
    useEffect(() => {
        if (!moved.current) return;
        const el = top.current;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 100, behavior: 'instant' }); // a glide makes taps miss
        el.focus({ preventScroll: true });
    }, [step, done]);
    const go = (n) => { moved.current = true; setStep(n); };

    const faultsIn = (s) => Object.fromEntries(visible(s, a).map((q) => [q.id, problem(q, a)]).filter(([, p]) => p));

    const next = (e) => {
        e.preventDefault();
        const faults = faultsIn(STEPS[step]);
        setErrors(faults);
        const first = Object.keys(faults)[0];
        if (first) {
            const el = document.getElementById(`q-${first}`);
            (el.matches('fieldset') ? el.querySelector('input') : el).focus();
            return;
        }
        if (STEPS[step].id === 'you' && !started.current && !trap.current?.value) {
            started.current = true;
            toSheet(a, 'started').catch(() => {}); // the full enquiry is sent at the end
        }
        // Changing one answer can bring up new questions further on, so stop at the first gap.
        if (editing) {
            const gap = STEPS.findIndex((s) => Object.keys(faultsIn(s)).length);
            if (gap === -1) setEditing(false);
            go(gap === -1 ? REVIEW : gap);
        } else go(step + 1);
    };

    const finish = async () => {
        if (trap.current?.value) { moved.current = true; setDone(true); return; }
        setBusy(true); setFailed(false);
        const placeable = pounds(a.amount) >= MIN_LOAN;
        const sends = [toSheet(a, placeable ? 'complete' : 'complete, under £50,000, not in the CRM')];
        if (placeable) {
            const extra = { landing_page: stored('boxx_landing_page'), referrer: stored('boxx_referrer') };
            const fields = { intake_key: CRM_INTAKE_KEY, ...forCrm(a) };
            const ref = referralCode();
            if (ref) fields.notes += `\n\nReferral: ${ref}`;
            Object.entries(extra).forEach(([k, v]) => { if (v) fields[k] = v; });
            sends.push(send(CRM_INTAKE_URL, fields));
        }
        const results = await Promise.allSettled(sends);
        setBusy(false);
        if (results.every((r) => r.status === 'rejected')) { setFailed(true); return; }
        if (placeable && isLive() && typeof window.fbq === 'function') window.fbq('track', 'Lead');
        moved.current = true;
        setDone(true);
    };

    const small = a.amount && pounds(a.amount) !== null && pounds(a.amount) < MIN_LOAN;
    const smallNote = small && (
        <p className="tip">Bridging lenders on our panel start at £50,000. If you’re not sure how much you need, ring us on <a className="link" href={PHONE_HREF}>{PHONE}</a>.</p>
    );

    let body;
    if (done) {
        body = (
            <div role="status">
                <h2 ref={top} tabIndex={-1}>Thanks{a.name ? `, ${a.name.split(/\s+/)[0]}` : ''}. We’ve got everything.</h2>
                <p>{small
                    ? 'The amount you need is below what our lenders usually offer. We’ve kept your details.'
                    : 'A case manager will go through your answers and be in touch about your options.'}</p>
                <p>If it’s urgent, ring us on <a className="link" href={PHONE_HREF}>{PHONE}</a>.</p>
            </div>
        );
    } else if (step === REVIEW) {
        body = (
            <>
                <h2 ref={top} tabIndex={-1}>Check your answers</h2>
                {STEPS.map((s, i) => (
                    <section className="chk" key={s.id}>
                        <header>
                            <h3>{s.id === 'purpose' ? 'Your enquiry' : s.id === 'you' ? 'Your details' : s.title}</h3>
                            <button type="button" className="link" onClick={() => { setEditing(true); go(i); }}>Change<span className="sr"> {s.title}</span></button>
                        </header>
                        <dl>
                            {visible(s, a).filter((q) => a[q.id]).map((q) => (
                                <div key={q.id}><dt>{labelOf(q, a)}</dt><dd>{showAnswer(q, a)}</dd></div>
                            ))}
                        </dl>
                    </section>
                ))}
                {smallNote}
                <button type="button" className="b" onClick={finish} disabled={busy}>{busy ? 'Sending…' : 'Send my enquiry'}</button>
                {failed && <p className="err" role="alert">That didn’t send. Please try again, or ring us on {PHONE}.</p>}
                <p className="fine">It’s free and there’s no obligation. Sending this isn’t a loan application.</p>
            </>
        );
    } else {
        const s = STEPS[step];
        body = (
            <form onSubmit={next} noValidate>
                <p className="count">Step {step + 1} of {STEPS.length}</p>
                <progress value={step + 1} max={STEPS.length} aria-hidden="true" />
                <h2 ref={top} tabIndex={-1}>{s.title}</h2>
                {visible(s, a).map((q) => <Question key={q.id} q={q} a={{ ...a, [q.id]: all[q.id] }} set={set} error={errors[q.id]} />)}
                {s.id === 'loan' && smallNote}
                {s.id === 'you' && (
                    <p className="fine">We’ll use your details to deal with your enquiry, and may ring you if you don’t finish the form. See our <Link className="link" to="/privacy-policy">privacy policy</Link>.</p>
                )}
                <div className="move">
                    {step > 0 && !editing && <button type="button" className="b k" onClick={() => { setErrors({}); go(step - 1); }}>Back</button>}
                    <button type="submit" className="b">Continue</button>
                </div>
            </form>
        );
    }

    return (
        <>
            {/* noIndex: a form, not a page to compete with the bridging loan pages in search. */}
            <SEO title="Tell us what you need" description="Answer a few questions about the property and the loan you need, and we’ll look at which bridging lenders could help." image="/social-card.jpg" noIndex={true} />
            <ResourceHero plain title="Tell us what you need" description="We only ask the questions that fit your situation. It’s free and there’s no obligation." showActions={false} />
            <div className="tell">
                {body}
                <div className="trap" aria-hidden="true"><label>Website<input ref={trap} name="website" tabIndex={-1} autoComplete="off" /></label></div>
            </div>
        </>
    );
};

export default TellUsWhatYouNeed;
