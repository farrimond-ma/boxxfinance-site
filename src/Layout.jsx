import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ChatWidgetProvider } from './components/chat/ChatWidgetContext';
import ReengageOpener from './components/chat/ReengageOpener';
import ContactMenu from './components/ContactMenu';
import { useEffect } from 'react';

// Pages where the floating "Talk to us" chat pill would compete with an
// already-open conversion funnel, so it's suppressed there.
const HIDE_FLOATING_CTA = ['/your-enquiry', '/tell-us-what-you-need', '/book-an-appointment', '/contact', '/bridging-loan-quote'];
const hideFloatingCta = (pathname) =>
    HIDE_FLOATING_CTA.includes(pathname) || pathname.startsWith('/chat-about-funding');

const Layout = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return (
        <div className="App">
            <ChatWidgetProvider>
                <ReengageOpener />
                <Navbar minimal={pathname === '/your-enquiry' || pathname === '/tell-us-what-you-need' || pathname === '/book-an-appointment'} />
                <main>
                    <Outlet />
                </main>
                <Footer />
                {/* Global "Get in Touch" launcher — WhatsApp, phone, live chat
                    and enquiry form. Appears site-wide except where suppressed
                    above. Was a chat-only button; people arriving on a funding
                    page want different routes to a human. */}
                {!hideFloatingCta(pathname) && <ContactMenu />}
            </ChatWidgetProvider>
        </div>
    );
};

export default Layout;
