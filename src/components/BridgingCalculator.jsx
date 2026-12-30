import React, { useState, useMemo } from 'react';

/**
 * Bridging loan cost calculator.
 *
 * Deliberately models the things the site's own article
 * (/insights/bridging-loan-calculator-uk) criticises basic calculators for
 * leaving out: arrangement, valuation and legal fees, and the three ways
 * interest can be charged. A loan × rate × term box would contradict our own
 * content, which says "there are the fees that most calculators simply don't
 * include".
 *
 * The amount entered is what the client RECEIVES. The fees, and interest paid up
 * front, are added on top to find the loan they would need.
 *
 * Ranges come from that article: monthly rates commonly 0.4%–1.5% depending on
 * lender, LTV and exit strength; arrangement fees typically 1–2%. Nothing here
 * is a quoted rate — the user sets every input, and the output is labelled
 * indicative throughout. This is a working illustration, not a decision in
 * principle, and the copy must never imply otherwise.
 */

const INTEREST_TYPES = [
    { id: 'serviced', label: 'Monthly', blurb: 'You pay it each month, like a standard loan. Known as serviced interest.' },
    { id: 'retained', label: 'Up front', blurb: 'It’s added to the loan at the start, so there’s nothing to pay each month. Known as retained interest.' },
    { id: 'rolled', label: 'At the end', blurb: 'It’s added to the loan and settled when you repay. Known as rolled-up interest.' },
];

const money = (n) =>
    n.toLocaleString('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

// A number box with a slider under it, both driving the same value.
const SliderField = ({ id, label, before, after, value, onChange, box, slider }) => (
    <div className="f">
        <label htmlFor={id}>{label}</label>
        <div className="n">{before}<input id={id} type="number" value={value} onChange={(e) => onChange(e.target.value)} {...box} />{after}</div>
        <input type="range" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} slider`} {...slider} />
    </div>
);

/** `ctaTo` is the quote form on the same page, or its address. */
const BridgingCalculator = ({ ctaTo = '#quote', heading = 'Work out what it would cost' }) => {
    const [amount, setAmount] = useState(250000);
    const [rate, setRate] = useState(0.75);      // % per month
    const [months, setMonths] = useState(12);
    const [interestType, setInterestType] = useState('rolled');
    const [arrangementPct, setArrangementPct] = useState(2);
    const [otherFees, setOtherFees] = useState(2500); // valuation + legals, indicative

    const result = useMemo(() => {
        const needed = Math.max(0, Number(amount) || 0);
        const r = Math.max(0, Number(rate) || 0) / 100;
        const n = Math.max(1, Number(months) || 1);
        const feePct = Math.max(0, Number(arrangementPct) || 0) / 100;
        const otherCosts = Math.max(0, Number(otherFees) || 0);

        // The arrangement fee and up-front interest are charged on the whole
        // loan, including the part that pays for them, so work back from the
        // amount needed: loan = (needed + costs) / (1 - those percentages).
        const share = 1 - feePct - (interestType === 'retained' ? r * n : 0);
        if (share <= 0) return null;
        const loan = (needed + otherCosts) / share;
        const arrangementFee = loan * feePct;

        // Rolled-up interest compounds monthly: the balance itself grows, which
        // is what makes it cost more than the simple figure people expect.
        const totalInterest = interestType === 'rolled'
            ? loan * (Math.pow(1 + r, n) - 1)
            : loan * r * n;

        return {
            needed,
            loan,
            arrangementFee,
            otherCosts,
            totalInterest,
            monthlyPayment: interestType === 'serviced' ? loan * r : 0,
            // Monthly interest is already paid and up-front interest is already
            // in the loan, so only rolled-up interest is added at the end.
            redemption: interestType === 'rolled' ? loan + totalInterest : loan,
            totalCost: totalInterest + arrangementFee + otherCosts,
        };
    }, [amount, rate, months, interestType, arrangementPct, otherFees]);

    const active = INTEREST_TYPES.find((t) => t.id === interestType);

    const plural = Number(months) === 1 ? '' : 's';

    return (
        <section className="sec pale" id="calculator">
            <div className="in">
                <h2>{heading}</h2>
                <p className="lede">Enter the amount you need. We’ll add the fees on top and show what you’d pay back.</p>
                <div className="calc">
                    <div>
                        <SliderField id="calc-amount" label="How much do you need?" before="£" value={amount} onChange={setAmount}
                            box={{ min: 0, step: 5000 }} slider={{ min: 50000, max: 2000000, step: 5000 }} />
                        <SliderField id="calc-term" label="Term" after="months" value={months} onChange={setMonths}
                            box={{ min: 1, max: 36 }} slider={{ min: 1, max: 36 }} />
                        <SliderField id="calc-rate" label="Interest per month" after="%" value={rate} onChange={setRate}
                            box={{ min: 0, max: 5, step: 0.05 }} slider={{ min: 0.4, max: 1.5, step: 0.05 }} />
                        <fieldset>
                            <legend>How would you like to pay the interest?</legend>
                            <div className="seg">
                                {INTEREST_TYPES.map((t) => (
                                    <label key={t.id}>
                                        <input type="radio" name="calc-interest" value={t.id} checked={interestType === t.id} onChange={() => setInterestType(t.id)} />
                                        {t.label}
                                    </label>
                                ))}
                            </div>
                            <p className="hint">{active.blurb}</p>
                        </fieldset>
                        <div className="row">
                            <label>Arrangement fee
                                <div className="n"><input type="number" min="0" max="10" step="0.25" value={arrangementPct} onChange={(e) => setArrangementPct(e.target.value)} />%</div>
                            </label>
                            <label>Valuation and legals
                                <div className="n">£<input type="number" min="0" step="250" value={otherFees} onChange={(e) => setOtherFees(e.target.value)} /></div>
                            </label>
                        </div>
                        <p className="hint">Rates are typically 0.45% to 1.5% a month and arrangement fees 1% to 2%.</p>
                    </div>

                    <div className="res" aria-live="polite">
                        {result ? (
                            <>
                                You’d receive
                                <output>{money(result.needed)}</output>
                                <dl>
                                    <div><dt>Arrangement fee</dt><dd>{money(result.arrangementFee)}</dd></div>
                                    <div><dt>Valuation and legals</dt><dd>{money(result.otherCosts)}</dd></div>
                                    <div><dt>Interest over {months || 1} month{plural}</dt><dd>{money(result.totalInterest)}</dd></div>
                                    <div className="t"><dt>Total cost</dt><dd>{money(result.totalCost)}</dd></div>
                                    <div><dt>Loan, including {interestType === 'retained' ? 'fees and interest' : 'fees'}</dt><dd>{money(result.loan)}</dd></div>
                                    {interestType === 'serviced' && <div className="t"><dt>To pay each month</dt><dd>{money(result.monthlyPayment)}</dd></div>}
                                    <div className="t"><dt>To repay at the end</dt><dd>{money(result.redemption)}</dd></div>
                                </dl>
                            </>
                        ) : (
                            <p className="warn">The interest and fees come to more than a loan could cover. Shorten the term, lower the rate or pay the interest another way.</p>
                        )}
                        <a className="b" href={ctaTo}>Get my free quote</a>
                        <small>Indicative only, worked from the numbers you enter, with the fees added to the loan. This is not a quote or a decision in principle. Actual terms depend on the property, how you’ll repay and the lender.</small>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default BridgingCalculator;
