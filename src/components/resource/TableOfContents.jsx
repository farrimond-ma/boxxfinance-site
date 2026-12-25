import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const Links = ({ items, active, onPick }) => (
    <ul>
        {items.map((i) => (
            <li key={i.id}><a href={`#${i.id}`} className={i.id === active ? 'on' : undefined} onClick={onPick}>{i.text}</a></li>
        ))}
    </ul>
);

// Beside the text on a wide screen, with the current section marked.
export const TocSide = ({ items, ctaTo = '#quote' }) => {
    const [active, setActive] = useState('');
    useEffect(() => {
        const mark = () => {
            let current = '';
            items.forEach((i) => {
                const el = document.getElementById(i.id);
                if (el && el.getBoundingClientRect().top < 170) current = i.id;
            });
            setActive(current);
        };
        mark();
        window.addEventListener('scroll', mark, { passive: true });
        return () => window.removeEventListener('scroll', mark);
    }, [items]);
    return (
        <aside className="toc" aria-label="On this page">
            <h2>On this page</h2>
            <Links items={items} active={active} />
            {ctaTo.startsWith('#')
                ? <a className="b" href={ctaTo}>Get my free quote</a>
                : <Link className="b" to={ctaTo}>Get my free quote</Link>}
        </aside>
    );
};

// Folded away above the text on phones and tablets.
export const TocFold = ({ items }) => {
    const [open, setOpen] = useState(false);
    if (items.length < 3) return null;
    return (
        <details className="acc mt" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
            <summary>On this page</summary>
            <Links items={items} onPick={() => setOpen(false)} />
        </details>
    );
};
