import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { ResourceHero } from '../components/resource/ResourceHero';
import '../components/resource/ResourcePage.css';

const NotFound = () => (
    <>
        {/* noIndex: 404.html is a real file at /404.html, so without it that page is indexable. */}
        <SEO title="Page Not Found" description="The page you are looking for could not be found." noIndex={true} />
        <ResourceHero plain title="Page not found" description="It may have moved, or the link may be out of date." primaryCtaTo="/" ctaLabel="Go to the homepage" />
        <section className="sec">
            <div className="in">
                <h2>Were you looking for one of these?</h2>
                <div className="loc">
                    <Link to="/funding-solutions/bridging-loans">Bridging loans</Link>
                    <Link to="/bridging-loan-calculator">Bridging loan calculator</Link>
                    <Link to="/insights">Insights</Link>
                    <Link to="/locations">Locations</Link>
                    <Link to="/chat-about-funding">Get a quote</Link>
                </div>
            </div>
        </section>
    </>
);

export default NotFound;
