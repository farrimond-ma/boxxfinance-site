import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PHONE, PHONE_HREF } from '../lib/contact';

const LINKS = [
    ['/funding-solutions/bridging-loans', 'Bridging loans'],
    ['/funding-solutions/development-finance', 'Development finance'],
    ['/bridging-loan-calculator', 'Calculator'],
    ['/about-us', 'About us'],
    ['/insights', 'Insights'],
    ['/contact', 'Contact'],
];

// White text over the hero photo, turning to a white bar once the page scrolls
// or the phone menu opens. Every page starts with a dark hero for it to sit on.
// `minimal` (the client form pages) keeps just the logo and phone number.
const Navbar = ({ minimal = false }) => {
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 40);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const close = () => setOpen(false);

    return (
        <header className={`nav${scrolled || open ? ' solid' : ''}${open ? ' open' : ''}`}>
            <div className="in">
                <Link className="logo" to="/" aria-label="Boxx Finance home" onClick={close}>
                    <img src="/images/site/logo-white.webp" alt="" width="367" height="113" />
                    <img src="/images/site/logo_black.webp" alt="" width="367" height="113" />
                </Link>
                {!minimal && (
                    <nav className="links" id="site-links" aria-label="Main">
                        {LINKS.map(([to, label]) => <Link key={to} to={to} onClick={close}>{label}</Link>)}
                    </nav>
                )}
                <a className="tel" href={PHONE_HREF}>{PHONE}</a>
                {!minimal && (
                    <button type="button" className="menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-links" onClick={() => setOpen((v) => !v)}>
                        <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                            <path d={open ? 'M6 6l16 16M22 6L6 22' : 'M3 7h22M3 14h22M3 21h22'} />
                        </svg>
                    </button>
                )}
            </div>
        </header>
    );
};

export default Navbar;
