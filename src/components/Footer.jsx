import React from 'react';
import { Link } from 'react-router-dom';
import { EMAIL, PHONE, PHONE_HREF } from '../lib/contact';
import { LOAN_TYPES } from '../data/loanTypes';

const Footer = () => (
    <footer className="foot">
        <div className="in">
            <div className="ft">
                <div className="ad">
                    <Link to="/"><img src="/images/site/logo_black.webp" alt="Boxx Finance" width="128" height="39" loading="lazy" /></Link>
                    <p>Atrium Business Centre,<br />North Caldeen Road,<br />Coatbridge, ML5 4EF</p>
                    <a href={`mailto:${EMAIL}`}>{EMAIL}</a><br />
                    <a href={PHONE_HREF}>{PHONE}</a>
                </div>
                <div>
                    <h3>Bridging loans for</h3>
                    <ul>
                        {LOAN_TYPES.map((t) => <li key={t.slug}><Link to={`/bridging-loans/${t.slug}`}>{t.name}</Link></li>)}
                    </ul>
                </div>
                <div>
                    <h3>Funding</h3>
                    <ul>
                        <li><Link to="/funding-solutions/bridging-loans">Bridging loans</Link></li>
                        <li><Link to="/funding-solutions/development-finance">Development finance</Link></li>
                        <li><Link to="/bridging-loan-quote">Bridging loan quote</Link></li>
                        <li><Link to="/bridging-loan-calculator">Bridging loan calculator</Link></li>
                        {/* Gives every location page a sitewide crawl path. */}
                        <li><Link to="/locations">UK locations</Link></li>
                        <li><Link to="/uk-sme-funding-index">UK SME Funding Index</Link></li>
                    </ul>
                </div>
                <div>
                    <h3>Boxx Finance</h3>
                    <ul>
                        <li><Link to="/about-us">About us</Link></li>
                        <li><Link to="/contact">Contact us</Link></li>
                        <li><Link to="/insights">Guides</Link></li>
                        <li><Link to="/partners">Broker partners</Link></li>
                        <li><Link to="/book-an-appointment">Book an appointment</Link></li>
                        <li><Link to="/privacy-policy">Privacy policy</Link></li>
                        <li><Link to="/legal-disclaimer">Legal disclaimer</Link></li>
                        <li><Link to="/terms-and-conditions">Terms and conditions</Link></li>
                    </ul>
                </div>
            </div>
            <div className="legal">
                <p>Boxx Finance Ltd is registered in Scotland, company number SC905235. Registered office: Atrium Business Centre, North Caldeen Road, Coatbridge ML5 4EF. We are a finance broker and not a lender. Regulated bridging loans are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273), Atrium Business Centre, North Caldeen Road, Coatbridge ML5 4EF.</p>
                <p>We work with a panel of lenders whose particulars will be supplied upon request to find a potentially suitable arrangement for your consideration. Funding is subject to lender criteria, status and terms. Typically we will receive commission from lenders for arranging finance. The amount of commission may vary depending on the lender and product.</p>
                <p>ICO registration number: ZC273334.</p>
                <p>&copy; {new Date().getFullYear()} Boxx Finance. All rights reserved.</p>
            </div>
            <a className="mem" href="https://www.nacfb.org/" target="_blank" rel="noopener noreferrer">
                <img src="/images/nacfb-member.webp" alt="Member of the National Association of Commercial Finance Brokers" width="150" height="36" loading="lazy" />
                Member 39886
            </a>
        </div>
    </footer>
);

export default Footer;
