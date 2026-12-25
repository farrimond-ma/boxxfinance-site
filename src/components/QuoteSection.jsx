import React from 'react';
import QuoteForm from './QuoteForm';
import { EMAIL, PHONE, PHONE_HREF } from '../lib/contact';

/**
 * Full-width photo and form, used at the foot of the homepage and service pages.
 * Holds the bridging quote form unless it is given another form as children.
 */
const QuoteSection = ({ page, purpose, title = 'Get your free quote', text = 'Fill in the form, or ring us and talk it through.', children }) => (
    <section className="quote" id="quote">
        <div className="qpic">
            <h2>{title}</h2>
            <p>{text}</p>
            <a className="big" href={PHONE_HREF}>{PHONE}</a>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </div>
        {children || <QuoteForm page={page} purpose={purpose} />}
    </section>
);

export default QuoteSection;
