import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import QuoteSection from '../components/QuoteSection';
import { ResourceHero } from '../components/resource/ResourceHero';
import { useChatWidget } from '../components/chat/ChatWidgetContext';
import { EMAIL, PHONE, PHONE_HREF, PHONE_SCHEMA, SMS_HREF, WHATSAPP, WHATSAPP_URL } from '../lib/contact';
import './ContactUs.css';

const schema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact Boxx Finance',
    url: 'https://boxxfinance.co.uk/contact',
    mainEntity: {
        '@type': 'Organization',
        name: 'Boxx Finance',
        url: 'https://boxxfinance.co.uk',
        telephone: PHONE_SCHEMA,
        email: EMAIL,
        address: {
            '@type': 'PostalAddress',
            streetAddress: 'Atrium Business Centre, North Caldeen Road',
            addressLocality: 'Coatbridge',
            postalCode: 'ML5 4EF',
            addressCountry: 'GB',
        },
    },
};

const ContactUs = () => {
    const { openChat } = useChatWidget();

    return (
        <>
            <SEO
                title="Contact Us About a Bridging Loan"
                description={`Talk to Boxx Finance about a bridging loan. Ring ${PHONE}, WhatsApp or text ${WHATSAPP}, email us, or send your details online.`}
                schema={schema}
                canonical="/contact"
            />
            <ResourceHero
                plain
                showActions={false}
                title="Contact us"
                description="Ring, message or email us, whichever suits you."
            />
            <section className="in sec">
                <ul className="ways">
                    <li>
                        <h2>Ring us</h2>
                        <a className="way" href={PHONE_HREF}>{PHONE}</a>
                        <p>Talk your plans through with one of the team.</p>
                    </li>
                    <li>
                        <h2>WhatsApp or text</h2>
                        <p className="way">{WHATSAPP}</p>
                        <p className="act">
                            <a className="b" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>
                            <a className="b k" href={SMS_HREF}>Send a text</a>
                        </p>
                    </li>
                    <li>
                        <h2>Email us</h2>
                        <a className="way" href={`mailto:${EMAIL}`}>{EMAIL}</a>
                    </li>
                    <li>
                        <h2>Chat online</h2>
                        <p>Ask our online assistant a question.</p>
                        <button type="button" className="b k" onClick={openChat}>Start a chat</button>
                    </li>
                    <li>
                        <h2>Book a call</h2>
                        <p>Pick a time that suits you and we’ll ring you then.</p>
                        <Link className="b k" to="/book-an-appointment">Choose a time</Link>
                    </li>
                    <li>
                        <h2>Our office</h2>
                        <address>Atrium Business Centre,<br />North Caldeen Road,<br />Coatbridge, ML5 4EF</address>
                    </li>
                </ul>
            </section>
            <QuoteSection page="Contact us" />
        </>
    );
};

export default ContactUs;
