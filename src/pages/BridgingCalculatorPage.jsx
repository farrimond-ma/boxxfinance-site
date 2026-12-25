import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import BridgingCalculator from '../components/BridgingCalculator';
import QuoteSection from '../components/QuoteSection';
import Faqs from '../components/resource/Faqs';
import { ResourceHero } from '../components/resource/ResourceHero';
import { faqSchemaFrom } from '../lib/faqSchema';
import '../components/resource/ResourcePage.css';

/**
 * Dedicated bridging calculator page.
 *
 * Positioning matters here. The site already has two articles titled as
 * calculators — /insights/bridging-loan-calculator-uk and
 * /insights/bridging-finance-calculator — which were already competing with
 * each other for the same query. This page is deliberately the TOOL: short,
 * calculator first, and it links out to those articles for the detail rather
 * than restating it. They in turn link here.
 *
 * That split is the point. If this page duplicated their explanation it would
 * be a third competitor for one term, which is the cannibalisation the
 * .htaccess consolidation redirects exist to clean up.
 */
const CALCULATOR_FAQ = [
    ['How is bridging loan interest calculated?', 'Bridging interest is quoted as a monthly rate, not a yearly one. You can pay it each month (serviced), add it to the loan at the start (retained) or let it build up and settle it at the end (rolled up). Rolled-up interest compounds each month, so it costs more than the same rate paid monthly.'],
    ['Why is the loan bigger than the amount I need?', 'So that you receive the full amount. The arrangement fee, valuation and legal costs are added on top. If you choose to pay the interest up front, that’s added too. To receive £250,000 with a 2% arrangement fee and £2,500 of valuation and legal costs, you’d need a loan of about £257,650 before any interest.'],
    ['Are these figures a quote?', 'No. The calculator works from the numbers you enter, so it is an illustration only. It is not a quote, a rate we have offered or a decision in principle. Actual terms depend on the property, how you’ll repay and the lender.'],
];

const BridgingCalculatorPage = () => (
    <>
        <SEO
            title="Bridging Loan Calculator"
            description="Work out what a bridging loan costs, with the arrangement, valuation and legal fees included. Compare paying interest monthly, up front or at the end."
            keywords="bridging loan calculator, bridging loan cost, bridging loan interest, rolled up interest, retained interest"
            schema={faqSchemaFrom(CALCULATOR_FAQ)}
        />
        <ResourceHero
            title="Bridging loan calculator"
            description="Most calculators show the interest and stop there. Enter the amount you need and this one adds the fees too, so you can see the full cost."
            heroImage="/images/hero/home-brick-homes.webp"
            primaryCtaTo="#calculator"
            ctaLabel="Work out the cost"
        />
        <BridgingCalculator heading="Your loan" />
        <div className="in art single">
            <article className="txt">
                <div className="prose">
                    <h2>Three ways to pay the interest</h2>
                    <p>Bridging interest is quoted monthly, and how you pay it changes the cost.</p>
                    <ul>
                        <li><strong>Monthly (serviced).</strong> You pay the interest each month and repay the loan at the end.</li>
                        <li><strong>Up front (retained).</strong> Interest for the whole term is added to the loan at the start. There’s nothing to pay each month, but you need a bigger loan.</li>
                        <li><strong>At the end (rolled up).</strong> Interest is added to the loan and settled when you repay. It compounds monthly, so the total is higher than the same rate paid monthly.</li>
                    </ul>
                    <h2>Ask for the amount you need</h2>
                    <p>Tell us how much money you need to receive, not the size of loan you think you should ask for. The fees are added on top, so the loan will be larger. Lenders work out the loan to value on that larger figure, so check it against the value of your property.</p>
                    <h2>Read more</h2>
                    <ul>
                        <li><Link to="/insights/bridging-loan-calculator-uk">How bridging loan costs work</Link></li>
                        <li><Link to="/insights/how-bridging-loan-interest-is-calculated">How bridging loan interest is calculated</Link></li>
                        <li><Link to="/funding-solutions/bridging-loans">What bridging loans are used for</Link></li>
                    </ul>
                </div>
                <h2>Common questions</h2>
                <div><Faqs items={CALCULATOR_FAQ} /></div>
            </article>
        </div>
        <QuoteSection page="Bridging loan calculator" />
    </>
);

export default BridgingCalculatorPage;
