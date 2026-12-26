import React, { useEffect, useState } from 'react';
import { PHONE, PHONE_HREF } from '../../lib/contact';
import './QuoteBar.css';

/**
 * Phones only: "Call" and "Get my free quote" fixed to the foot of articles,
 * town and county pages. It takes the place of the round contact button there
 * (see QuoteBar.css). Hidden over the hero, the page's own quote form and the
 * closing band, which all offer the same thing.
 */
const QuoteBar = () => {
    const [shown, setShown] = useState(false);

    useEffect(() => {
        let frame = 0;
        const check = () => {
            frame = 0;
            const h = window.innerHeight;
            const form = document.getElementById('quote')?.getBoundingClientRect();
            const end = document.querySelector('.end')?.getBoundingClientRect();
            const onForm = form && form.top < h - 80 && form.bottom > 80;
            setShown(window.scrollY > h * 0.6 && !onForm && !(end && end.top < h));
        };
        const queue = () => { if (!frame) frame = requestAnimationFrame(check); };
        check();
        window.addEventListener('scroll', queue, { passive: true });
        window.addEventListener('resize', queue);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', queue);
            window.removeEventListener('resize', queue);
        };
    }, []);

    return (
        <div className={`qbar${shown ? ' on' : ''}`}>
            <a className="b k" href={PHONE_HREF} aria-label={`Call ${PHONE}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                Call
            </a>
            <a className="b" href="#quote">Get my free quote</a>
        </div>
    );
};

export default QuoteBar;
