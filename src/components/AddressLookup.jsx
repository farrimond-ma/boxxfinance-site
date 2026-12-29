import React, { useEffect, useRef, useState } from 'react';

const API = '/api/address.php';

/**
 * Start typing an address and pick it from the list. Suggestions come through our own
 * server (public/api/address.php), which holds the key. If the lookup is off, down or
 * doesn't know the address, the visitor just types it: the box is always a normal text box.
 */
const AddressLookup = ({ id, value, onChange, invalid, describedBy }) => {
    const [hits, setHits] = useState([]);
    const [active, setActive] = useState(-1);
    const [off, setOff] = useState(false);
    const [busy, setBusy] = useState(false);
    const typed = useRef(false); // only look up what was typed, not what was picked
    const box = useRef(null);

    useEffect(() => {
        const q = value.trim();
        if (off || !typed.current || q.length < 4) { setHits([]); return undefined; }
        const stop = new AbortController();
        const wait = setTimeout(async () => {
            try {
                const r = await fetch(`${API}?q=${encodeURIComponent(q.slice(0, 120))}`, { signal: stop.signal });
                if (!r.ok) throw new Error('off');
                const list = (await r.json()).hits;
                if (!Array.isArray(list)) throw new Error('off');
                setHits(list); setActive(-1);
            } catch (e) {
                if (e.name !== 'AbortError') { setOff(true); setHits([]); }
            }
        }, 350);
        return () => { clearTimeout(wait); stop.abort(); };
    }, [value, off]);

    const pick = async (hit) => {
        typed.current = false;
        setHits([]); setBusy(true);
        onChange(hit.text);
        try {
            const r = await fetch(`${API}?id=${encodeURIComponent(hit.id)}`);
            const full = r.ok ? (await r.json()).address : '';
            if (full && !typed.current) onChange(full);
        } catch { /* keep the suggestion; they can finish it by hand */ }
        setBusy(false);
    };

    const onKeyDown = (e) => {
        if (!hits.length) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive((n) => (n + 1) % hits.length); }
        if (e.key === 'ArrowUp') { e.preventDefault(); setActive((n) => (n <= 0 ? hits.length : n) - 1); }
        if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(hits[active]); }
        if (e.key === 'Escape') setHits([]);
    };

    return (
        <div className="adr" ref={box} onBlur={(e) => { if (!box.current?.contains(e.relatedTarget)) setHits([]); }}>
            <input id={id} type="text" value={value} maxLength={250} autoComplete="off" role="combobox" aria-autocomplete="list"
                placeholder={off ? 'House number, street, town and postcode' : 'Start typing the address or postcode'}
                aria-expanded={hits.length > 0} aria-controls={`${id}-list`} aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
                aria-invalid={invalid || undefined} aria-describedby={describedBy} aria-busy={busy}
                onChange={(e) => { typed.current = true; onChange(e.target.value); }} onKeyDown={onKeyDown} />
            {hits.length > 0 && (
                <ul id={`${id}-list`} role="listbox" aria-label="Matching addresses">
                    {hits.map((h, i) => (
                        <li key={h.id} id={`${id}-${i}`} role="option" aria-selected={i === active} tabIndex={-1}
                            onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)}>{h.text}</li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default AddressLookup;
