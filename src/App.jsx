import React, { useEffect } from 'react';
import { Navigate, Routes, Route, useLocation } from 'react-router-dom';
import Layout from './Layout';
import Home from './pages/Home';
import ServicePage from './pages/ServicePage';
import LoanTypePage from './pages/LoanTypePage';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import MultiStepForm from './pages/MultiStepForm';
import PrivacyPolicy from './pages/PrivacyPolicy';
import LegalDisclaimer from './pages/LegalDisclaimer';
import TermsConditions from './pages/TermsConditions';
import SmeFundingIndex from './pages/SmeFundingIndex';
import BridgingCalculatorPage from './pages/BridgingCalculatorPage';
import BridgingQuotePage from './pages/BridgingQuotePage';
import NotFound from './pages/NotFound';
import ContentDashboard from './pages/ContentDashboard';
import './App.css';
import ScrollToTop from './components/ScrollToTop';
import LocationPage from './pages/LocationPage';
import CountyPage from './pages/CountyPage';
import Locations from './pages/Locations';
import FundingSolutions from './pages/FundingSolutions';
import Partners from './pages/Partners';
import AboutUs from './pages/AboutUs';
import ContactUs from './pages/ContactUs';
import AdLandingBridgingLoans from './pages/AdLandingBridgingLoans';
import MetaBridgingLoans from './pages/MetaBridgingLoans';
import AdLandingBridgingUnregulated from './pages/AdLandingBridgingUnregulated';
import YourEnquiry from './pages/YourEnquiry';
import TellUsWhatYouNeed from './pages/TellUsWhatYouNeed';
import EnquiryForm from './components/EnquiryForm';
import AdStopRepossession from './pages/AdStopRepossession';
import BookAppointment from './pages/BookAppointment';
import ChatbotTest from './pages/ChatbotTest';

// Clients still hold links to the old address, each with a private ?t= code, so keep the query.
const OldEnquiryLink = () => <Navigate to={{ pathname: '/your-enquiry', search: useLocation().search }} replace />;

function App() {
  // Capture a partner's ?ref=CODE on first load and keep it for the session, so
  // an enquiry that starts on any page still attributes to the introducer.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) sessionStorage.setItem('boxx_ref', ref.slice(0, 40));
  }, []);

  // Capture the very first page of this session — full URL incl. query string, so any
  // utm_*/gclid params a paid campaign attaches survive — and keep it for every form the visitor
  // might eventually submit, however many pages they browse first. Guarded so a later hard
  // refresh on some other page doesn't overwrite the true landing page with wherever they are now.
  useEffect(() => {
    if (!sessionStorage.getItem('boxx_landing_page')) {
      sessionStorage.setItem('boxx_landing_page', window.location.href.slice(0, 500));
      // Where they were before our site (Google, ChatGPT, Facebook...), sent with every enquiry as 'referrer' so the CRM can show
      // "Came from" on the case. 'direct' when the browser gives none (typed in, a bookmark, or hidden), or it's one of our own pages.
      let ref = document.referrer || '';
      try { if (ref && new URL(ref).hostname === window.location.hostname) ref = ''; } catch { ref = ''; }
      sessionStorage.setItem('boxx_referrer', (ref || 'direct').slice(0, 300));
    }
  }, []);

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="funding-solutions" element={<FundingSolutions />} />
          <Route path="funding-solutions/:slug" element={<ServicePage />} />
          <Route path="bridging-loans" element={<Navigate to="/funding-solutions/bridging-loans" replace />} />
          <Route path="bridging-loans/:slug" element={<LoanTypePage />} />
          <Route path="insights" element={<Blog />} />
          <Route path="insights/:slug" element={<BlogPost />} />
          <Route path="chat-about-funding" element={<MultiStepForm />} />
          <Route path="chat-about-funding/:slug" element={<MultiStepForm />} />
          <Route path="your-enquiry" element={<YourEnquiry />} />
          <Route path="tell-us-what-you-need" element={<TellUsWhatYouNeed />} />
          <Route path="progress-your-application" element={<OldEnquiryLink />} />
          {/* 2026-11-26: the two web enquiry forms (brief, then the visitor chooses a call or
              more questions). Deliberately separate from your-enquiry above,
              which mirrors the CRM Fact Find and is used for repossession cases and chase
              links; that flow is left untouched. */}
          <Route path="bridging-enquiry" element={<EnquiryForm service="bridging" />} />
          <Route path="development-finance-enquiry" element={<EnquiryForm service="development" />} />
          {/* Facebook ad landing page sending cold traffic straight to the repossession fact
              find (same fields/submit path as YourEnquiry, via ApplicationForm) —
              nested under Layout (unlike the ad pages below) so it keeps the site header and
              the AI chat widget, since this is a full fact-find form, not a single-CTA page. */}
          <Route path="ads/stop-repossession" element={<AdStopRepossession />} />
          <Route path="book-an-appointment" element={<BookAppointment />} />
          <Route path="privacy-policy" element={<PrivacyPolicy />} />
          <Route path="legal-disclaimer" element={<LegalDisclaimer />} />
          <Route path="terms-and-conditions" element={<TermsConditions />} />
          {/* Single page only. The old /uk-sme-funding-index/:archiveSlug routes
              served 61 months of fabricated "archives" and now return 410 Gone. */}
          <Route path="bridging-loan-quote" element={<BridgingQuotePage />} />
          <Route path="bridging-loan-calculator" element={<BridgingCalculatorPage />} />
          <Route path="uk-sme-funding-index" element={<SmeFundingIndex />} />
          <Route path="partners" element={<Partners />} />
          <Route path="about-us" element={<AboutUs />} />
          <Route path="contact" element={<ContactUs />} />
          <Route path="locations" element={<Locations />} />
          <Route path="locations/county/:countySlug" element={<CountyPage />} />
          <Route path="locations/:slug" element={<LocationPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        {/* Dashboard sits outside Layout — no navbar, no footer */}
        <Route path="/dashboard" element={<ContentDashboard />} />
        {/* Ad landing page — outside Layout deliberately: paid traffic should
            see a single-purpose page with a form in the hero, not the full
            site nav pulling attention away from conversion. */}
        <Route path="/ads/bridging-loans" element={<AdLandingBridgingLoans />} />
        <Route path="/meta/bridging-loans" element={<MetaBridgingLoans />} />
        <Route path="/fb/bridging-funding" element={<AdLandingBridgingUnregulated />} />
        {/* Internal chatbot test page — outside Layout, noindex'd, not in the
            sitemap, not linked from anywhere. See src/pages/ChatbotTest.jsx. */}
        <Route path="/internal/chatbot-preview" element={<ChatbotTest />} />
      </Routes>
    </>
  );
}

export default App;
