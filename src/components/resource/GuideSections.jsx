import React from 'react';
import { headingId } from './articleHtml';
import { DEALS } from '../../data/deals';

// The text is ours (data/loanTypes.js, data/bridgingGuide.js) and may carry <strong> and <a>.
const Text = ({ as = 'p', html }) => React.createElement(as, { dangerouslySetInnerHTML: { __html: html } });

/** The sections of a loan page: each has a heading and any of p, ul, ol, table, deals, steps, after. */
const GuideSections = ({ sections }) => (
    <div className="prose">
        {sections.map((s) => (
            <React.Fragment key={s.h}>
                <h2 id={headingId(s.h)}>{s.h}</h2>
                {(s.p || []).map((t) => <Text key={t} html={t} />)}
                {s.ul && <ul>{s.ul.map((t) => <Text key={t} as="li" html={t} />)}</ul>}
                {s.ol && <ol>{s.ol.map((t) => <Text key={t} as="li" html={t} />)}</ol>}
                {/* Figure tables (rates, light vs heavy works, worked examples).
                    Only sections that set `table` render one, so the loan type
                    pages that don't are unchanged. An empty first heading gives
                    a row-label column, as in the light/heavy comparison. */}
                {s.table && (
                    <table>
                        {s.table.head && (
                            <thead>
                                <tr>{s.table.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr>
                            </thead>
                        )}
                        <tbody>
                            {s.table.rows.map((row, r) => (
                                <tr key={r}>
                                    {row.map((cell, c) => <Text key={c} as="td" html={cell} />)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {s.deals && (
                    <div className="run run--deals">
                        {DEALS.filter(([, title]) => s.deals.includes(title)).map(([amount, title, text, days]) => (
                            <div key={title}><b>{amount}</b><div><strong>{title}</strong><p>{text} Completed in {days}.</p></div></div>
                        ))}
                    </div>
                )}
                {s.steps && (
                    <div className="run">
                        {s.steps.map(([when, what]) => <div key={when}><b>{when}</b><Text as="span" html={what} /></div>)}
                    </div>
                )}
                {(s.after || []).map((t) => <Text key={t} html={t} />)}
            </React.Fragment>
        ))}
    </div>
);

export default GuideSections;
