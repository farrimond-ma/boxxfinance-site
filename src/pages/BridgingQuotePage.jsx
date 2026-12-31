import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import QuoteSection from '../components/QuoteSection';
import Faqs from '../components/resource/Faqs';
import { FinalCtaBand, ResourceHero } from '../components/resource/ResourceHero';
import { faqSchemaFrom } from '../lib/faqSchema';
import '../components/resource/ResourcePage.css';

/**
 * /bridging-loan-quote: the site's quote page. The old addresses, /chat-about-funding and
 * /chat-about-funding/bridging-loans, still show this page because they are in hundreds of
 * messages and adverts, but they name this address as the one for Google to list.
 *
 * The form comes first. The example is made up and says so; its figures are worked out here
 * with the same sum as BridgingCalculator.jsx, so the lines always add up.
 */
const QUOTE_PATH = '/bridging-loan-quote';

const NEEDED = 200000;
const COSTS = 2500;
const FEE = 0.02;
const RATE = 0.0075;
const MONTHS = 12;
// Rounded to whole pounds first, so the lines on the page add up exactly.
const loan = Math.round((NEEDED + COSTS) / (1 - FEE));
const interest = Math.round(loan * (Math.pow(1 + RATE, MONTHS) - 1));
const pounds = (n) => `£${Math.round(n).toLocaleString('en-GB')}`;
const EXAMPLE = [
    ['Money you receive', pounds(NEEDED)],
    ['Valuation and legal work', pounds(COSTS)],
    ['Arrangement fee (2% of the loan)', pounds(loan * FEE)],
    ['Total loan', pounds(loan)],
    ['Interest at 0.75% a month', pounds(interest)],
    ['Total to repay after 12 months', pounds(loan + interest)],
];

const FAQS = [
    ['Is a bridging loan quote free?', 'Yes. It’s free to ask us for a quote and there’s no obligation to go ahead. If a loan does go ahead, the lender will typically pay us commission.'],
    ['Will asking for a quote affect my credit score?', 'Sending this form doesn’t run a credit check. A lender will look at your credit history later on, before it agrees to lend. Ask first whether that will be a soft or a hard search, because other lenders can see a hard one.'],
    ['Can I get a quote before I’ve found a property?', 'Yes. We can talk through what you might be able to borrow and what it could cost. A lender can’t confirm a loan until it knows which property it will be secured on.'],
    ['Can I get a quote with bad credit?', 'Yes. Tell us about any missed payments, defaults or CCJs at the start. They don’t always rule a loan out, but they can affect which lenders will help and what you pay.'],
    ['How much can I borrow?', 'Bridging loans on our panel run from £50,000 to £30 million, usually up to 70% of the property’s value.'],
    ['Is a quote the same as a loan offer?', 'No. A quote is based on what you’ve told us. A lender only makes a formal offer after it has checked your details and the property, so the figures can change.'],
];

const BridgingQuotePage = () => (
    <>
        <SEO
            title="Bridging Loan Quote: Free, No Obligation"
            description="Get a free bridging loan quote. Tell us what it’s for and how much you need, and we’ll search 50+ lenders. See what a quote includes and how to compare two."
            canonical={QUOTE_PATH}
            schema={faqSchemaFrom(FAQS)}
        />
        <ResourceHero plain title="Get a bridging loan quote" description="Five quick questions. It’s free and there’s no obligation." showActions={false} />
        <QuoteSection page={`Quote page: ${QUOTE_PATH}`} title="What happens next" text="One of the team will ring you to talk it through. If it’s urgent, ring us." />
        <div className="in art single">
            <article className="txt">
                <div className="prose">
                    <h2>How your quote works</h2>
                    <ol>
                        <li><strong>Send the form.</strong> Tell us what the loan is for and roughly how much you need. A guess is fine.</li>
                        <li><strong>We ring you.</strong> We’ll ask about the property, any mortgage on it and how you plan to repay the loan.</li>
                        <li><strong>We look for a lender.</strong> We search our panel of 50+ lenders and go through the costs with you. You decide whether to go ahead.</li>
                    </ol>
                    <p>Just want a rough idea first? Our <Link to="/bridging-loan-calculator">bridging loan calculator</Link> shows the full cost, and you don’t need to give your name.</p>

                    <h2>What we’ll ask you</h2>
                    <p>Don’t worry if you haven’t got all of this. It just helps us give you a closer figure.</p>
                    <ul>
                        <li>What the property is worth, or what you’re paying for it</li>
                        <li>What’s still owed on it</li>
                        <li>How much you need and how soon</li>
                        <li>How you’ll repay the loan, such as by selling or moving to a mortgage</li>
                        <li>Any credit problems, such as missed payments or a CCJ</li>
                    </ul>

                    <h2>What a quote looks like</h2>
                    <p><strong>This is a made-up example.</strong> A landlord needs {pounds(NEEDED)} for 12 months, secured on a property worth £400,000. The fees are added to the loan and all the interest is paid at the end.</p>
                    <div className="table-wrap"><table>
                        <thead><tr><th>What it’s for</th><th>Amount</th></tr></thead>
                        <tbody>{EXAMPLE.map(([what, amount]) => <tr key={what}><td>{what}</td><td>{amount}</td></tr>)}</tbody>
                    </table></div>
                    <p>It isn’t an offer, and your own costs will be different. Across our panel, interest is typically 0.45% to 1.5% a month and the arrangement fee is 1% to 2%.</p>

                    <h2>How to compare two quotes</h2>
                    <p>The lowest monthly rate isn’t always the cheapest loan. Ask for these on every quote:</p>
                    <ul>
                        <li><strong>The total you’d repay,</strong> with every fee included.</li>
                        <li><strong>How much money you’ll actually receive</strong> once fees and interest have been taken off.</li>
                        <li><strong>Any broker, admin or exit fees,</strong> and whether you’d owe them if the loan didn’t go ahead.</li>
                        <li><strong>Whether you can repay early,</strong> and if there’s a minimum amount of interest to pay.</li>
                        <li><strong>What happens if you repay late.</strong> This can get expensive, so ask what the lender would charge.</li>
                    </ul>

                    <h2>What can change the figure</h2>
                    <p>A quote is based on what you tell us. It can go up or down if the property is valued at a different figure, the lender finds something on your credit file, or your plan for repaying the loan changes. That’s why it helps to tell us everything at the start. If you’ve had credit problems, read our guide to <Link to="/insights/bridging-lenders-no-credit-check-uk">bad credit bridging loans</Link>.</p>

                    <h2>If it’s your own home</h2>
                    <p>Loans secured on a home you live in are normally regulated. These are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273). Your home may be repossessed if you don’t keep up repayments or repay the loan at the end of its term.</p>
                    <p>New to this? Start with <Link to="/funding-solutions/bridging-loans">how bridging loans work</Link>. For larger building projects, use our <Link to="/development-finance-enquiry">development finance form</Link>.</p>
                </div>
                <h2>Common questions</h2>
                <div><Faqs items={FAQS} /></div>
            </article>
        </div>
        <FinalCtaBand ctaTo="#quote" title="Ready for your quote?" />
    </>
);

export default BridgingQuotePage;
