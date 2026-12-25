import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AMOUNT_BANDS } from './AmountBandSelect';
import { BELOW_MINIMUM_BAND, PURPOSES, sendEnquiry } from '../lib/enquiry';
import { PHONE, PHONE_HREF } from '../lib/contact';

/**
 * The site's one quote form: homepage, articles, locations, service pages,
 * loan-type pages and the /chat-about-funding page. Same questions everywhere,
 * so every enquiry reaches the CRM in the same shape.
 *
 * `page` is what the case manager sees as the page it came from; `purpose`
 * pre-selects the reason on pages that are about one.
 */
const QuoteForm = ({ page, purpose = '', className = '' }) => {
    const [form, setForm] = useState({ purpose, amount: '', name: '', phone: '', email: '', website: '' });
    const [status, setStatus] = useState('idle'); // idle | sending | done | low | error

    const onChange = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') e.target.setCustomValidity('');
        setForm((f) => ({ ...f, [name]: value }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        const phone = e.currentTarget.elements.phone;
        if (form.phone.replace(/\D/g, '').length < 10) {
            phone.setCustomValidity('Please enter a full UK phone number.');
            phone.reportValidity();
            return;
        }
        // Hidden field that only a bot fills in: look successful, send nothing.
        if (form.website) { setStatus('done'); return; }
        setStatus('sending');
        try {
            const { sentToCrm } = await sendEnquiry(form, page);
            setStatus(sentToCrm ? 'done' : 'low');
        } catch {
            setStatus('error');
        }
    };

    if (status === 'done' || status === 'low') {
        return (
            <div className={`qf qf-done ${className}`} role="status">
                <h3>Thanks{form.name.trim() ? `, ${form.name.trim().split(/\s+/)[0]}` : ''}. We’ve got your details.</h3>
                {status === 'done' ? (
                    <p>One of the team will ring you to talk it through. If it’s urgent, ring us on <a className="link" href={PHONE_HREF}>{PHONE}</a>.</p>
                ) : (
                    <p>
                        Bridging lenders on our panel start at £50,000. If you might need more than you’ve asked for, ring us on{' '}
                        <a className="link" href={PHONE_HREF}>{PHONE}</a> and we’ll talk it through.
                    </p>
                )}
            </div>
        );
    }

    return (
        <form className={`qf ${className}`} onSubmit={onSubmit}>
            <label>What is the bridging loan for?
                <select name="purpose" required value={form.purpose} onChange={onChange}>
                    <option value="">Select a reason</option>
                    {Object.keys(PURPOSES).map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
            </label>
            <label>How much do you need?
                <select name="amount" required value={form.amount} onChange={onChange}>
                    <option value="">Select amount</option>
                    {AMOUNT_BANDS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
            </label>
            {form.amount === BELOW_MINIMUM_BAND && (
                <p className="note full">
                    Bridging lenders on our panel start at £50,000. Not sure how much you need? Ring us on{' '}
                    <a className="link" href={PHONE_HREF}>{PHONE}</a>.
                </p>
            )}
            <label className="full">Full name
                <input name="name" autoComplete="name" required value={form.name} onChange={onChange} />
            </label>
            <label>Phone
                <input type="tel" name="phone" autoComplete="tel" required value={form.phone} onChange={onChange} />
            </label>
            <label>Email
                <input type="email" name="email" autoComplete="email" required value={form.email} onChange={onChange} />
            </label>
            <div className="trap" aria-hidden="true">
                <label>Website<input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={onChange} /></label>
            </div>
            <button type="submit" className="b full" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Send my enquiry'}
            </button>
            {status === 'error' && (
                <p className="full warn" role="alert">
                    That didn’t send. Please try again, or ring us on <a className="link" href={PHONE_HREF}>{PHONE}</a>.
                </p>
            )}
            <p className="full fine">
                We’ll use your details to deal with your enquiry. See our <Link className="link" to="/privacy-policy">privacy policy</Link>.
            </p>
        </form>
    );
};

export default QuoteForm;
