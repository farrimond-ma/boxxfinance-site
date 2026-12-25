import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SEO from '../components/SEO';
import AmountBandSelect from '../components/AmountBandSelect';
import EnquiryForm from '../components/EnquiryForm';
import QuoteSection from '../components/QuoteSection';
import { ResourceHero } from '../components/resource/ResourceHero';
import { serviceContent } from '../data/services';
import { GOOGLE_SCRIPT_URL, postForm, referralCode } from '../lib/enquiry';
import { PHONE, PHONE_HREF } from '../lib/contact';
import '../components/resource/ResourcePage.css';
import './MultiStepForm.css';

/** /chat-about-funding and /chat-about-funding/bridging-loans: the site's quote form. */
const BridgingQuote = ({ canonical }) => (
    <>
        <SEO
            title="Get a Bridging Loan Quote"
            description="Tell us what the loan is for and how much you need. We’ll search our panel of 50+ lenders and ring you to talk it through. Free, with no obligation."
            canonical={canonical}
        />
        <ResourceHero plain title="Get a bridging loan quote" description="Five quick questions. It’s free and there’s no obligation." showActions={false} />
        <QuoteSection page="Quote page: /chat-about-funding" title="What happens next" text="One of the team will ring you to talk it through. If it’s urgent, ring us." />
        <section className="sec">
            <div className="in">
                <h2>Building or converting?</h2>
                <p>For larger building projects, use our <Link className="link" to="/development-finance-enquiry">development finance form</Link>.</p>
            </div>
        </section>
    </>
);

// Helper component for currency input
const CurrencyInput = ({ label, name, value, onChange, placeholder }) => {
    const formatValue = (val) => {
        if (!val) return '';
        return '£ ' + parseInt(val).toLocaleString();
    };

    const handleChange = (e) => {
        // Remove non-numeric characters
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        onChange({ target: { name, value: rawValue } });
    };

    return (
        <div className="quiz-input-group">
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>{label}</label>
            <input
                type="text"
                name={name}
                className="quiz-input"
                placeholder={placeholder}
                value={formatValue(value)}
                onChange={handleChange}
            />
        </div>
    );
};

/** Three short steps for the services with no form of their own. These go to the Sheet, not the bridging CRM. */
const ServiceEnquiry = ({ service }) => {
    const [step, setStep] = useState(1);
    const [status, setStatus] = useState('idle'); // idle | sending | done | error
    const [formData, setFormData] = useState({
        amount: '', purpose: '',
        companyName: '', industry: '', tradingStatus: '', yearsTrading: '', turnover: '',
        contactName: '', email: '', phone: '', preferredContact: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (step < 3) { setStep(step + 1); return; }
        setStatus('sending');
        const ref = referralCode();
        try {
            await postForm(GOOGLE_SCRIPT_URL, {
                source: 'Multi-Step Form',
                name: formData.contactName,
                email: formData.email,
                phone: formData.phone,
                company_name: formData.companyName,
                industry: formData.industry,
                trading_status: formData.tradingStatus,
                years_trading: formData.yearsTrading,
                turnover: formData.turnover,
                funding_amount: formData.amount,
                funding_type: service.title,
                funding_purpose: formData.purpose,
                preferred_contact: formData.preferredContact,
                ...(ref ? { referral_code: ref } : {}),
            });
            if (typeof window.fbq === 'function') window.fbq('track', 'Lead');
            setStatus('done');
            window.scrollTo(0, 0);
        } catch {
            setStatus('error');
        }
    };

    return (
        <div className="multi-step-page">
            <SEO title={`${service.title} Enquiry`} description={`Tell us what you need and we’ll come back to you about ${service.title.toLowerCase()}. Free, with no obligation.`} noIndex={true} />
            <ResourceHero plain title={`${service.title} enquiry`} description={service.description} showActions={false} />
            <div className="service-layout single-column">
                <div className="multi-step-container">
                    {status === 'done' ? (
                        <div role="status">
                            <h2 className="step-title">Thanks. We’ve got your details.</h2>
                            <p>We normally reply within one working day. If it’s urgent, ring us on <a className="link" href={PHONE_HREF}>{PHONE}</a>.</p>
                        </div>
                    ) : (
                    <form onSubmit={onSubmit}>
                    <p className="step-count">Step {step} of 3</p>
                    {/* Step 1 (non-bridging): Requirement */}
                    {step === 1 && (
                        <div className="step-content">
                            <h2 className="step-title">What are you looking for?</h2>
                            <p className="step-subtitle">
                                All information is handled confidentially and reviewed by a funding specialist. We do not share details without your consent.
                            </p>


                            <AmountBandSelect
                                label="Approximate funding amount required"
                                name="amount"
                                value={formData.amount}
                                onChange={handleChange}
                            />

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    How soon do you need it?
                                </label>
                                <input
                                    type="text"
                                    name="purpose"
                                    className="quiz-input"
                                    placeholder="e.g. Next 2 weeks, 1 month..."
                                    value={formData.purpose}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    )}

                    {/* Step 2 (business): Business Overview */}
                    {step === 2 && (
                        <div className="step-content">
                            <h2 className="step-title">Business Overview</h2>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Business Name</label>
                                <input
                                    type="text"
                                    name="companyName"
                                    className="quiz-input"
                                    placeholder="Your Business Name"
                                    value={formData.companyName}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Industry / Sector</label>
                                <input
                                    type="text"
                                    name="industry"
                                    className="quiz-input"
                                    placeholder="e.g. Construction, Retail, etc."
                                    value={formData.industry}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Trading Status</label>
                                <select
                                    name="tradingStatus"
                                    className="quiz-input"
                                    value={formData.tradingStatus}
                                    onChange={handleChange}
                                >
                                    <option value="">Select...</option>
                                    <option value="Limited Company">Limited Company</option>
                                    <option value="Sole Trader">Sole Trader</option>
                                    <option value="Partnership">Partnership</option>
                                    <option value="LLP">LLP</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Years Trading</label>
                                <select
                                    name="yearsTrading"
                                    className="quiz-input"
                                    value={formData.yearsTrading}
                                    onChange={handleChange}
                                >
                                    <option value="">Select...</option>
                                    <option value="<1">Less than 1 year</option>
                                    <option value="1-2">1 - 2 years</option>
                                    <option value="2-5">2 - 5 years</option>
                                    <option value="5+">5+ years</option>
                                </select>
                            </div>

                            <CurrencyInput
                                label="Approximate Annual Turnover"
                                name="turnover"
                                value={formData.turnover}
                                onChange={handleChange}
                                placeholder="e.g. £ 250,000"
                            />
                        </div>
                    )}

                    {/* Step 3: Contact Details */}
                    {step === 3 && (
                        <div className="step-content">
                            <h2 className="step-title">Contact Details</h2>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Full Name</label>
                                <input
                                    type="text"
                                    name="contactName"
                                    className="quiz-input"
                                    required
                                    placeholder="Your Name"
                                    value={formData.contactName}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Email Address</label>
                                <input
                                    type="email"
                                    name="email"
                                    className="quiz-input"
                                    required
                                    placeholder="name@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Phone Number</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    className="quiz-input"
                                    required
                                    placeholder="07700 900000"
                                    value={formData.phone}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="quiz-input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Preferred Contact Method</label>
                                <select
                                    name="preferredContact"
                                    className="quiz-input"
                                    value={formData.preferredContact}
                                    onChange={handleChange}
                                >
                                    <option value="">Select...</option>
                                    <option value="Phone">Phone</option>
                                    <option value="Email">Email</option>
                                    <option value="Any">Any</option>
                                </select>
                            </div>

                            <p className="step-subtitle">
                                We’ll use these details solely to respond to your enquiry.
                            </p>
                        </div>
                    )}

                        {status === 'error' && (
                            <p className="warn" role="alert">That didn’t send. Please try again, or ring us on <a className="link" href={PHONE_HREF}>{PHONE}</a>.</p>
                        )}
                        <div className="form-actions">
                            {step > 1 && <button type="button" className="btn btn-outline" onClick={() => setStep(step - 1)}>Back</button>}
                            <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
                                {status === 'sending' ? 'Sending…' : (step === 3 ? 'Send my enquiry' : 'Continue')}
                            </button>
                        </div>
                    </form>
                    )}
                </div>
            </div>
        </div>
    );
};

const MultiStepForm = () => {
    const { slug } = useParams();
    const service = slug && Object.hasOwn(serviceContent, slug) ? serviceContent[slug] : null;
    if (!service || slug === 'bridging-loans') return <BridgingQuote canonical="/chat-about-funding" />;
    if (slug === 'development-finance') return <EnquiryForm service="development" />;
    return <ServiceEnquiry key={slug} service={service} />;
};

export default MultiStepForm;
