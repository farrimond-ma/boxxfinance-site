import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LOAN_TYPES } from '../data/loanTypes';

/** The six reasons people borrow, each linking to its own page. */
const LoanTypePicker = ({ heading = 'What do you need the money for?' }) => {
    const [on, setOn] = useState(0);
    return (
        <>
            <h2>{heading}</h2>
            <div className="uses">
                <div className="pics" aria-hidden="true">
                    {LOAN_TYPES.map((t, i) => (
                        <img key={t.slug} src={t.image} alt="" loading="lazy" className={i === on ? 'on' : undefined} style={{ objectPosition: `${t.position} 50%` }} />
                    ))}
                </div>
                <ul>
                    {LOAN_TYPES.map((t, i) => (
                        <li key={t.slug}>
                            <Link to={`/bridging-loans/${t.slug}`} className={i === on ? 'on' : undefined} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
                                <img src={t.image.replace('.webp', '-sm.webp')} alt="" loading="lazy" />
                                <h3>{t.name}</h3>
                                <p>{t.line}</p>
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7" /></svg>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </>
    );
};

export default LoanTypePicker;
