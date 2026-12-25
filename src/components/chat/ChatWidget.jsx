import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PHONE, PHONE_HREF } from '../../lib/contact';
import { loanTypeBySlug } from '../../data/loanTypes';
import './ChatWidget.css';


// Infers a rough page category from the URL path, sent to the backend so
// the model's system prompt gets useful page context (item 13/14 of the
// brief) without needing every page to explicitly wire it up.
function inferPageCategory(pathname) {
    if (/^\/progress-your-application/.test(pathname)) return 'progress application page (existing case, repossession risk)';
    if (/^\/ads\/stop-repossession/.test(pathname)) return 'stop repossession ad landing page (new enquiry, repossession/receivership risk, contact details not yet given)';
    if (/^\/funding-solutions\/bridging-loans/.test(pathname)) return 'bridging finance service page';
    if (/^\/funding-solutions\//.test(pathname)) return 'commercial finance service page (non-bridging)';
    if (/^\/bridging-loans\//.test(pathname)) return `bridging loans page: ${loanTypeBySlug(pathname.split('/')[2])?.name || 'general'}`;
    if (/^\/ads\/bridging-loans/.test(pathname)) return 'bridging loans ad landing page';
    if (/auction/.test(pathname)) return 'auction finance content';
    if (/^\/locations\/county\//.test(pathname)) return 'county location hub page';
    if (/^\/locations\//.test(pathname)) return 'town/city bridging finance location page';
    if (/^\/insights\//.test(pathname)) return 'blog article';
    if (pathname === '/') return 'homepage';
    return 'general site page';
}

// Pacing so replies feel typed by a person rather than instant. The dots appear after a short
// "reading" pause, and a reply is held until a length-based minimum has passed. Time the API
// already took counts towards that minimum, so slow responses get little or no extra wait.
const READ_DELAY_MS = 600;
const TYPE_BASE_MS = 900;
const TYPE_PER_CHAR_MS = 10;
const TYPE_MAX_MS = 4500;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function TypingIndicator() {
    return (
        <div className="chat-bubble chat-bubble-assistant chat-typing" aria-label="Typing">
            <span></span><span></span><span></span>
        </div>
    );
}

const ChatWidget = ({ isOpen, onClose, seed, onSeedConsumed }) => {
    const location = useLocation();
    const [messages, setMessages] = useState([]); // {role: 'user'|'assistant', content}
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false); // request in flight; locks the input
    const [showDots, setShowDots] = useState(false); // typing indicator, after the read pause
    const [leadCaptured, setLeadCaptured] = useState(false);
    const [error, setError] = useState('');
    const listRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [isOpen]);

    // A re-engagement text link (see reengage.php) opens the widget already knowing who the
    // visitor is and whether they tapped YES or NO — phrased as a normal opening message so it
    // reads like something they'd have typed themselves, rather than a hidden system prompt.
    useEffect(() => {
        if (!isOpen || !seed || messages.length > 0) return;
        const opener = seed.name
            ? `Hi, I'm ${seed.name}. I got a text asking if I still want a bridging loan: ${seed.answer === 'no' ? "no, I don't need one anymore." : 'yes, I still do.'}`
            : `I got a text asking if I still want a bridging loan: ${seed.answer === 'no' ? "no, I don't need one anymore." : 'yes, I still do.'}`;
        sendMessage(opener);
        onSeedConsumed?.();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, seed]);

    useEffect(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
        }
    }, [messages, showDots]);

    const pageContext = {
        url: typeof window !== 'undefined' ? window.location.href : '',
        title: typeof document !== 'undefined' ? document.title : '',
        category: inferPageCategory(location.pathname),
        // First page of the session (see App.jsx) — distinct from `url` above, which is wherever
        // the chat happens to be opened, not necessarily where the visitor actually landed.
        landingPage: typeof window !== 'undefined' ? (sessionStorage.getItem('boxx_landing_page') || '') : '',
        // Where they were before our site (see App.jsx), for the CRM's "Came from".
        referrer: typeof window !== 'undefined' ? (sessionStorage.getItem('boxx_referrer') || '') : '',
    };

    const sendMessage = async (text) => {
        const trimmed = text.trim();
        if (!trimmed || isTyping) return;

        // Fires once per browser session, on the first message only — a real Meta standard event
        // ("someone engaged in a contact/chat"), separate from the "Lead" event that only fires
        // once details are actually captured. Lets Meta build Custom/Lookalike audiences from
        // people who show this earlier-funnel interest, even if they never become a full lead.
        if (messages.length === 0 && typeof window.fbq === 'function' && !sessionStorage.getItem('boxx_chat_contact_fired')) {
            window.fbq('track', 'Contact');
            sessionStorage.setItem('boxx_chat_contact_fired', '1');
        }

        const nextMessages = [...messages, { role: 'user', content: trimmed }];
        setMessages(nextMessages);
        setInput('');
        setIsTyping(true);
        setError('');
        const startedAt = Date.now();
        const dotsTimer = setTimeout(() => setShowDots(true), READ_DELAY_MS);

        try {
            const res = await fetch('/api/chat.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: nextMessages, pageContext }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || `Something went wrong. You can also call us on ${PHONE}.`);
                return;
            }

            const typingMs = Math.min(TYPE_BASE_MS + String(data.reply || '').length * TYPE_PER_CHAR_MS, TYPE_MAX_MS);
            const remaining = READ_DELAY_MS + typingMs - (Date.now() - startedAt);
            if (remaining > 0) await sleep(remaining);

            setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
            if (data.leadCaptured) setLeadCaptured(true);
        } catch {
            setError(`Chat is having trouble connecting. You can call us directly on ${PHONE}.`);
        } finally {
            clearTimeout(dotsTimer);
            setShowDots(false);
            setIsTyping(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        sendMessage(input);
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Only visible/interactive on mobile (see CSS) — on desktop the
                panel is a small anchored popover, not a modal, so nothing
                should dim the rest of the page or capture clicks. */}
            <div className="chat-backdrop" onClick={onClose} aria-hidden="true"></div>
            <div className="chat-panel" role="dialog" aria-label="Chat with Boxx Finance">
            <div className="chat-header">
                <div className="chat-header-info">
                    <span className="chat-header-dot" aria-hidden="true"></span>
                    <div>
                        <h3>Boxx Finance</h3>
                        <p>Usually replies in a minute</p>
                    </div>
                </div>
                <div className="chat-header-actions">
                    <a href={PHONE_HREF} className="chat-header-call" aria-label={`Call ${PHONE}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                        </svg>
                    </a>
                    <button type="button" className="chat-header-close" onClick={onClose} aria-label="Close chat">
                        &times;
                    </button>
                </div>
            </div>

            <div className="chat-messages" ref={listRef}>
                {messages.length === 0 && (
                    <div className="chat-greeting">
                        <div className="chat-bubble chat-bubble-assistant">
                            Hi, my name is Claire.
                        </div>
                        <div className="chat-bubble chat-bubble-assistant">
                            How can I help?
                        </div>
                    </div>
                )}

                {messages.map((m, i) => (
                    <div key={i} className={`chat-bubble chat-bubble-${m.role}`}>
                        {m.content}
                    </div>
                ))}

                {showDots && <TypingIndicator />}

                {leadCaptured && (
                    <div className="chat-lead-confirmation">
                        Thanks, a member of the team will be in touch shortly. You can keep chatting or call {PHONE} any time.
                    </div>
                )}

                {error && <div className="chat-error">{error}</div>}
            </div>

            <form className="chat-input-row" onSubmit={handleSubmit}>
                <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message..."
                    aria-label="Type your message"
                    disabled={isTyping}
                />
                <button type="submit" className="chat-send" disabled={isTyping || !input.trim()} aria-label="Send">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                </button>
            </form>
            </div>
        </>
    );
};

export default ChatWidget;
