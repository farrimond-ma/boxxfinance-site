import React from 'react';

// Answers sit inside <details>, so they are in the page's HTML whether or not
// they are open. `items` is the same list the page's FAQ schema is built from.
const Faqs = ({ items }) => items.map(([q, a]) => (
    <details className="acc" key={q}>
        <summary>{q}</summary>
        <p>{a}</p>
    </details>
));

export default Faqs;
