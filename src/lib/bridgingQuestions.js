// Every question on /tell-us-what-you-need, and what makes each one appear.
// A question with `when` is only asked if that returns true for the answers so
// far, and an answer whose question has since disappeared is never sent.
//
// type: choice | money | text | long | date | number | address | tel | email
// `optional` questions can be left blank; everything else shown must be answered.

export const PURPOSES = {
    repossession: 'Stop a repossession or clear arrears',
    ending: 'Repay a loan that’s ending',
    auction: 'Buy at auction',
    chain: 'Buy before my current home sells',
    buy: 'Buy another property',
    refurb: 'Refurbish a property',
    build: 'Build, convert or finish a development',
    inherited: 'Deal with an inherited property',
    raise: 'Raise money against a property I own',
    other: 'Something else',
};

const YES_NO = ['Yes', 'No'];
const PEOPLE = ['Just me', 'Me and someone else'];
export const OWN = 'I already own it';
export const BUY = 'I’m buying it';
export const REPAY = 'The new loan will repay it';
export const BEHIND = 'It stays, and the new loan sits behind it';
export const MIN_LOAN = 50000;

export const pounds = (v) => {
    const s = String(v ?? '').toLowerCase().replace(/[£,\s]/g, '');
    const m = s.match(/^(\d+(?:\.\d+)?)(k|m)?$/);
    return m ? Math.round(Number(m[1]) * ({ k: 1e3, m: 1e6 }[m[2]] || 1)) : null;
};
export const asMoney = (n) => `£${n.toLocaleString('en-GB')}`;

const SCOTTISH = /^(AB|DD|DG|EH|FK|G|HS|IV|KA|KW|KY|ML|PA|PH|TD|ZE)\d/;
const POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i;
export const postcodeIn = (text) => {
    const m = String(text || '').match(POSTCODE);
    return m ? `${m[1]} ${m[2]}`.toUpperCase() : '';
};
export const inScotland = (address) => {
    const pc = postcodeIn(address);
    return SCOTTISH.test(pc) && !pc.startsWith('TD15'); // TD15 is Berwick, in England
};

const is = (...p) => (a) => p.includes(a.purpose);
const asksOwner = is('refurb', 'build', 'other');
export const owns = (a) => is('repossession', 'ending', 'inherited', 'raise')(a) || (asksOwner(a) && a.owner === OWN);
export const buys = (a) => is('auction', 'chain', 'buy')(a) || (asksOwner(a) && a.owner === BUY);
const found = (a) => !buys(a) || a.found === 'Yes';
const owes = (a) => owns(a) && pounds(a.owed) > 0;
const threatened = (a) => a.purpose === 'repossession' || (owes(a) && a.threat === 'Yes');
const works = (a) => a.works === 'Yes'; // always asked, never assumed from the reason for the loan
const personal = (a) => PEOPLE.includes(a.borrower);
const repays = (a) => owes(a) && (a.purpose === 'ending' || a.existingLoan === REPAY);

/** Lending against the property as a percentage of its value, or null. */
export const loanToValue = (a) => {
    const values = [pounds(a.value), buys(a) && pounds(a.price)].filter(Boolean);
    const loan = pounds(a.amount);
    if (!values.length || !loan) return null;
    const owed = owes(a) ? pounds(a.owed) : 0;
    return (repays(a) ? Math.max(loan, owed) : loan + owed) / Math.min(...values) * 100;
};
const needsMore = (a) => a.purpose !== 'chain' && loanToValue(a) > 70;

export const STEPS = [
    {
        id: 'purpose', title: 'What do you need the loan for?',
        questions: [{ id: 'purpose', label: 'What do you need the loan for?', hideLabel: true, type: 'choice', options: Object.entries(PURPOSES) }],
    },
    {
        id: 'you', title: 'How do we reach you?',
        questions: [
            { id: 'name', label: 'Your full name', type: 'text', autoComplete: 'name' },
            { id: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' },
            { id: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
            { id: 'dob', label: 'Your date of birth', type: 'date', past: true, autoComplete: 'bday' },
        ],
    },
    {
        id: 'property', title: 'The property',
        questions: [
            { id: 'owner', label: 'Do you already own the property?', type: 'choice', options: [OWN, BUY], when: asksOwner },
            { id: 'found', label: 'Have you found the property?', type: 'choice', options: YES_NO, when: buys },
            { id: 'area', label: 'Where are you looking?', type: 'text', when: (a) => buys(a) && a.found === 'No' },
            { id: 'address', label: 'Address of the property', type: 'address', when: (a) => (!asksOwner(a) || a.owner) && found(a) },
            { id: 'propertyType', label: 'What type of property is it?', type: 'choice', options: ['House', 'Flat', 'Shared house (HMO)', 'Block of flats', 'Part shop, part home', 'Commercial', 'Land'] },
            { id: 'livedShare', label: 'How much of it is a home?', type: 'choice', options: ['Less than half', 'About half', 'More than half', 'Not sure'], when: (a) => a.propertyType === 'Part shop, part home' },
            { id: 'tenure', label: 'Is it freehold or leasehold?', type: 'choice', options: ['Freehold', 'Leasehold', 'Not sure'], when: (a) => found(a) && !inScotland(a.address) },
            { id: 'leaseYears', label: 'How many years are left on the lease?', type: 'number', optional: true, hint: 'Leave blank if you’re not sure.', when: (a) => found(a) && !inScotland(a.address) && a.tenure === 'Leasehold' },
            { id: 'value', label: 'What is it worth today?', type: 'money', hint: 'Your best estimate is fine.', when: found },
            { id: 'livesThere', label: 'Do you or a close family member live there, or plan to?', type: 'choice', options: YES_NO },
            { id: 'let', label: 'Is it rented out?', type: 'choice', options: YES_NO, when: (a) => found(a) && a.livesThere === 'No' && a.propertyType !== 'Land' },
            { id: 'rent', label: 'How much is the rent each month?', type: 'money', when: (a) => found(a) && a.livesThere === 'No' && a.propertyType !== 'Land' && a.let === 'Yes' },
        ],
    },
    {
        id: 'situation', title: 'Your situation',
        questions: [
            // What is owed on a property they own
            { id: 'owed', label: 'How much do you owe on the property in total?', type: 'money', zero: true, hint: 'Include the mortgage, any arrears and any other loans secured on it. Put 0 if there’s nothing.', when: owns },
            { id: 'lenders', label: 'Who do you owe it to?', type: 'text', hint: 'For example, the bank or lender’s name.', when: owes },
            { id: 'existingLoan', label: 'What should happen to what you owe now?', type: 'choice', options: [REPAY, BEHIND, 'Not sure'], when: (a) => owes(a) && a.purpose !== 'ending' },
            { id: 'threat', label: 'Is anyone threatening to repossess the property?', type: 'choice', options: YES_NO, when: (a) => owes(a) && a.purpose !== 'repossession' },
            // Repossession
            { id: 'threatBy', label: 'Who is taking action?', type: 'choice', options: ['My lender', 'A receiver', 'Someone else', 'Nobody yet'], when: threatened },
            { id: 'threatStage', label: 'What stage is it at?', type: 'choice', options: ['Missed payments or letters', 'Court proceedings started', 'Court has granted possession', 'Eviction date set', 'Receiver appointed', 'Not sure'], when: threatened },
            { id: 'threatDate', label: 'Court or eviction date, if you have one', type: 'date', optional: true, when: threatened },
            { id: 'arrears', label: 'Roughly how much are the arrears?', type: 'money', zero: true, when: threatened },
            // A loan that is ending
            { id: 'endDate', label: 'What date does the loan end, or did it end?', type: 'date', when: is('ending') },
            { id: 'notRepaid', label: 'What has stopped it being repaid so far?', type: 'long', when: is('ending') },
            // Auction
            { id: 'won', label: 'Have you won the auction?', type: 'choice', options: ['Yes', 'No, I’m still to bid'], when: is('auction') },
            { id: 'auctionDate', label: 'When is the auction?', type: 'date', optional: true, when: (a) => is('auction')(a) && a.won === 'No, I’m still to bid' },
            { id: 'completeBy', label: 'When do you have to complete?', type: 'date', when: (a) => is('auction')(a) && a.won === 'Yes' },
            { id: 'depositPaid', label: 'Have you paid the auction deposit?', type: 'choice', options: YES_NO, when: (a) => is('auction')(a) && a.won === 'Yes' },
            // Buying before selling
            { id: 'homeAddress', label: 'Address of your current home', type: 'address', when: is('chain') },
            { id: 'homeValue', label: 'What is your current home worth?', type: 'money', when: is('chain') },
            { id: 'homeOwed', label: 'How much do you owe on it?', type: 'money', zero: true, hint: 'Put 0 if there’s nothing.', when: is('chain') },
            { id: 'homeSale', label: 'Where are you with selling it?', type: 'choice', options: ['Not on the market yet', 'On the market', 'Under offer', 'Contracts exchanged'], when: is('chain') },
            { id: 'homePrice', label: 'What is the asking price, or the offer you’ve accepted?', type: 'money', when: (a) => is('chain')(a) && a.homeSale && a.homeSale !== 'Not on the market yet' },
            // Any purchase
            { id: 'offer', label: 'Has your offer been accepted?', type: 'choice', options: YES_NO, when: (a) => buys(a) && a.purpose !== 'auction' && found(a) },
            { id: 'price', label: 'What is the purchase price?', type: 'money', hint: 'If you don’t know yet, put the most you expect to pay.', when: buys },
            { id: 'below', label: 'Is that less than the property is worth?', type: 'choice', options: ['Yes', 'No', 'Not sure'], when: (a) => a.purpose === 'buy' && found(a) },
            { id: 'belowWhy', label: 'Why is it being sold for less?', type: 'text', when: (a) => a.purpose === 'buy' && found(a) && a.below === 'Yes' },
            { id: 'deposit', label: 'How much can you put in yourself?', type: 'money', zero: true, when: buys },
            { id: 'depositFrom', label: 'Where is that money coming from?', type: 'choice', options: ['Savings', 'Selling a property', 'A gift from family', 'Another loan', 'Somewhere else'], when: (a) => buys(a) && pounds(a.deposit) > 0 },
            // Inherited
            { id: 'probate', label: 'Has probate been granted?', hint: 'In Scotland this is called confirmation.', type: 'choice', options: ['Yes', 'Applied for', 'Not yet', 'Not sure'], when: is('inherited') },
            { id: 'executor', label: 'Are you an executor?', type: 'choice', options: YES_NO, when: is('inherited') },
            { id: 'heirs', label: 'Is anyone else inheriting a share?', type: 'choice', options: YES_NO, when: is('inherited') },
            { id: 'heirsMoney', label: 'What is the money for?', type: 'choice', options: ['Inheritance tax', 'Repairs', 'Buying someone out', 'Paying off debts', 'Something else'], when: is('inherited') },
            // Raising money, or anything not listed
            { id: 'raiseFor', label: 'What is the money for?', type: 'choice', options: ['Business', 'A tax bill', 'Divorce or separation', 'Another property', 'Something else'], when: is('raise') },
            { id: 'detail', label: 'Tell us a bit more', type: 'long', when: is('raise', 'other') },
            { id: 'deadline', label: 'Is there a deadline? If so, when?', type: 'date', optional: true, when: is('raise', 'other', 'inherited') },
            // Development
            { id: 'units', label: 'How many homes or units will there be?', type: 'number', when: is('build') },
            { id: 'buildStage', label: 'What stage is the building work at?', type: 'choice', options: ['Not started', 'Under way', 'Nearly finished', 'Finished', 'Stopped part way'], when: is('build') },
            { id: 'spent', label: 'How much has been spent on it so far?', type: 'money', zero: true, when: (a) => is('build')(a) && a.buildStage && a.buildStage !== 'Not started' },
        ],
    },
    {
        id: 'loan', title: 'The loan',
        questions: [
            { id: 'amount', label: 'How much money do you need?', type: 'money', hint: (a) => (repays(a) ? 'Include what’s needed to repay the money you owe now.' : 'Your best estimate is fine.') },
            { id: 'speed', label: 'When do you need it?', type: 'choice', options: ['Within 2 weeks', 'Within a month', '1 to 3 months', 'No rush'] },
            { id: 'works', label: (a) => (is('refurb', 'build')(a) ? 'Is there any building work still to do?' : 'Are you planning any building work?'), type: 'choice', options: YES_NO },
            { id: 'worksWhat', label: 'What work is planned?', type: 'long', when: works },
            { id: 'worksCost', label: 'Roughly what will the work cost?', type: 'money', when: works },
            { id: 'worksValue', label: 'What will the property be worth afterwards?', type: 'money', when: works },
            { id: 'planning', label: 'Is planning permission needed?', type: 'choice', options: ['Not needed', 'Needed, and it’s in place', 'Applied for', 'Needed, not applied for yet', 'Not sure'], when: works },
            { id: 'worksBefore', label: 'Have you done a project like this before?', type: 'choice', options: YES_NO, when: works },
            { id: 'extra', label: 'Is there another property you could offer as security?', hint: 'Lenders usually go up to around 70% of the value. Another property can help above that.', type: 'choice', options: YES_NO, when: needsMore },
            { id: 'extraAddress', label: 'Address of the other property', type: 'address', when: (a) => needsMore(a) && a.extra === 'Yes' },
            { id: 'extraValue', label: 'What is the other property worth?', type: 'money', when: (a) => needsMore(a) && a.extra === 'Yes' },
            { id: 'extraOwed', label: 'How much do you owe on the other property?', type: 'money', zero: true, hint: 'Put 0 if there’s nothing.', when: (a) => needsMore(a) && a.extra === 'Yes' },
        ],
    },
    {
        id: 'borrower', title: 'Who’s borrowing',
        questions: [
            { id: 'borrower', label: 'Who will take out the loan?', type: 'choice', options: [...PEOPLE, 'A limited company', 'A partnership', 'A trust'] },
            { id: 'name2', label: 'The other person’s full name', type: 'text', when: (a) => a.borrower === PEOPLE[1] },
            { id: 'dob2', label: 'Their date of birth', type: 'date', past: true, when: (a) => a.borrower === PEOPLE[1] },
            { id: 'phone2', label: 'Their phone number', type: 'tel', optional: true, when: (a) => a.borrower === PEOPLE[1] },
            { id: 'orgName', label: 'What is it called?', type: 'text', hint: 'If the company isn’t set up yet, just say so.', when: (a) => a.borrower && !personal(a) },
            { id: 'orgNumber', label: 'Company number, if you have it', type: 'text', optional: true, when: (a) => ['A limited company', 'A partnership'].includes(a.borrower) },
            { id: 'orgPeople', label: (a) => `Who are the ${{ 'A limited company': 'directors', 'A partnership': 'partners', 'A trust': 'trustees' }[a.borrower]}?`, type: 'text', when: (a) => a.borrower && !personal(a) },
            { id: 'uk', label: 'Do you live in the UK?', type: 'choice', options: YES_NO },
            { id: 'country', label: 'Which country do you live in?', type: 'text', when: (a) => a.uk === 'No' },
            { id: 'nationality', label: 'What is your nationality?', type: 'text', when: (a) => a.uk === 'No' },
            { id: 'credit', label: 'In the last 3 years, have you had any missed loan or mortgage payments, County Court Judgments (CCJs), an IVA or bankruptcy?', type: 'choice', options: YES_NO, hint: 'It rarely stops a bridging loan. It helps us go to the right lender.' },
            { id: 'creditDetail', label: 'What happened, when, and is it settled?', type: 'long', when: (a) => a.credit === 'Yes' },
            { id: 'insolvent', label: 'Are you bankrupt or in an IVA now?', type: 'choice', options: YES_NO, when: (a) => a.credit === 'Yes' },
        ],
    },
    {
        id: 'repay', title: 'Paying it back',
        questions: [
            { id: 'exit', label: 'How will you repay the loan?', type: 'choice', options: ['Sell a property', 'Remortgage', 'Another way'] },
            { id: 'exitWhen', label: 'When do you expect to repay it?', type: 'choice', options: ['Within 3 months', '3 to 6 months', '6 to 12 months', 'Longer than 12 months'] },
            { id: 'onMarket', label: 'Is the property you’ll sell on the market?', type: 'choice', options: YES_NO, when: (a) => a.exit === 'Sell a property' && a.purpose !== 'chain' },
            { id: 'salePrice', label: 'What is the asking price?', type: 'money', when: (a) => a.exit === 'Sell a property' && a.purpose !== 'chain' && a.onMarket === 'Yes' },
            { id: 'spokenLender', label: 'Have you spoken to a mortgage lender or broker about it?', type: 'choice', options: YES_NO, when: (a) => a.exit === 'Remortgage' },
            { id: 'blocker', label: 'What is stopping you remortgaging now?', type: 'long', when: (a) => a.exit === 'Remortgage' },
            { id: 'exitOther', label: 'How will you repay it?', type: 'long', when: (a) => a.exit === 'Another way' },
            { id: 'anything', label: 'Anything else we should know?', type: 'long', optional: true },
        ],
    },
];

export const visible = (step, a) => step.questions.filter((q) => !q.when || q.when(a));

/** Only the answers whose questions are on show, checked in order so a hidden answer cannot keep another on show. */
export const liveAnswers = (all) => {
    let a = all;
    for (let i = 0; i < 6; i += 1) {
        const next = {};
        STEPS.forEach((s) => visible(s, a).forEach((q) => { if (String(a[q.id] ?? '').trim()) next[q.id] = String(a[q.id]).trim(); }));
        if (Object.keys(next).length === Object.keys(a).length) return next;
        a = next;
    }
    return a;
};

const age = (iso) => (Date.now() - new Date(iso).getTime()) / 31557600000;

/** What is wrong with an answer, in words, or ''. */
export const problem = (q, a) => {
    const v = String(a[q.id] ?? '').trim();
    if (!v) return q.optional ? '' : (q.type === 'choice' ? 'Please choose one.' : 'Please fill this in.');
    if (q.type === 'money') {
        const n = pounds(v);
        if (n === null) return 'Please put one figure, like 250,000.';
        if (n === 0 && !q.zero) return 'Please put a figure above 0.';
    }
    if (q.type === 'number' && !/^\d{1,4}$/.test(v)) return 'Please put a whole number.';
    if (q.type === 'tel' && v.replace(/\D/g, '').length < 10) return 'Please put the full phone number.';
    if (q.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)) return 'Please check the email address.';
    if (q.type === 'address' && !postcodeIn(v)) return 'Please include the full postcode.';
    if (q.type === 'date') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return 'Please check the date.';
        if (q.past && (age(v) < 18 || age(v) > 110)) return 'Please check the date of birth. Borrowers must be 18 or over.';
    }
    return '';
};

export const labelOf = (q, a) => (typeof q.label === 'function' ? q.label(a) : q.label);
export const hintOf = (q, a) => (typeof q.hint === 'function' ? q.hint(a) : q.hint);
export const showAnswer = (q, a) => {
    const v = String(a[q.id] ?? '');
    if (q.id === 'purpose') return PURPOSES[v] || v;
    if (q.type === 'money' && pounds(v) !== null) return asMoney(pounds(v));
    if (q.type === 'date' && v) return v.split('-').reverse().join('/');
    return v;
};

const CONTACT = ['name', 'phone', 'email', 'dob'];
/** The whole form as readable lines, for the case notes and the backup Sheet. */
export const answersAsText = (a) => STEPS.flatMap((s) => {
    const lines = visible(s, a).filter((q) => a[q.id] && !CONTACT.includes(q.id)).map((q) => `${labelOf(q, a)} ${showAnswer(q, a)}`);
    return lines.length ? [s.id === 'purpose' ? '' : `\n${s.title.toUpperCase()}`, ...lines] : [];
}).filter(Boolean).join('\n').trim();

/** Things a case manager must see first. */
export const flags = (a) => [
    personal(a) && (a.livesThere === 'Yes' || a.purpose === 'chain') && 'MAY BE REGULATED: a home is involved. Mark Higgins to check before any terms go out.',
    threatened(a) && a.threatDate && `COURT OR EVICTION DATE: ${showAnswer({ id: 'threatDate', type: 'date' }, a)}`,
    a.completeBy && `AUCTION COMPLETION DATE: ${showAnswer({ id: 'completeBy', type: 'date' }, a)}`,
    loanToValue(a) > 70 && `OVER 70% OF THE VALUE (about ${Math.round(loanToValue(a))}%)`,
    a.insolvent === 'Yes' && 'BANKRUPT OR IN AN IVA NOW',
].filter(Boolean);

const cut = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s);
const KIND = { 'Part shop, part home': 'Semi-commercial', Commercial: 'Commercial', Land: 'Land' };
// The CRM only understands its Facebook form's words for timing.
const SPEED = { 'Within 2 weeks': 'In the next 10 days', 'Within a month': '10-30 days', '1 to 3 months': 'Not in the next 30 days', 'No rush': 'Not in the next 30 days' };

/** The answers in the CRM's own fields (intake.php). Whatever has no field is in the notes, which hold every answer. */
export const forCrm = (a) => {
    const buying = buys(a);
    const org = !personal(a);
    const company = a.borrower === 'A limited company';
    const out = {
        full_name: a.name, client_email: a.email, client_phone: a.phone, client_dob: a.dob,
        source: 'Website form',
        // Both always sent: left blank, the CRM assumes the client is facing repossession.
        loan_purpose: cut([PURPOSES[a.purpose], a.raiseFor || a.heirsMoney].filter(Boolean).join(': '), 250),
        repossession_threat: threatened(a) ? 'yes' : 'no',
        loan_purpose_type: buying ? 'Purchase' : (repays(a) ? 'Refinance' : ''),
        loan_amount_required: pounds(a.amount), loan_amount_basis: 'Net',
        security_address: cut(a.address || (a.area && `Not found yet. Looking in: ${a.area}`), 250),
        security_value: pounds(a.value), security_type: KIND[a.propertyType] || 'Residential',
        security_use: a.livesThere === 'Yes' ? 'Main residence' : 'Investment',
        tenure: a.tenure === 'Not sure' ? '' : a.tenure, leasehold_years_remaining: a.leaseYears,
        purchase_address: buying ? cut(a.address, 250) : '', purchase_price: pounds(a.price),
        amount_owed: owns(a) ? pounds(a.owed) : '', existing_loan_outstanding: owes(a) ? pounds(a.owed) : '',
        existing_lender_name: cut(a.lenders, 180),
        charge_type: !owes(a) || repays(a) ? '1st charge' : (a.existingLoan === BEHIND ? '2nd charge' : ''),
        speed_required: SPEED[a.speed],
        applicant_type: `${a.uk === 'No' ? 'Non-UK' : 'UK'} ${org && company ? 'Company' : 'Resident'}`,
        adverse_credit: a.credit === 'Yes' ? 'yes' : 'no', adverse_credit_details: a.creditDetail,
        exit_strategy: { 'Sell a property': 'sale', Remortgage: 'refinance', 'Another way': 'other' }[a.exit],
        exit_strategy_notes: cut([a.exitWhen, a.onMarket && `On the market: ${a.onMarket}`, a.blocker || a.exitOther].filter(Boolean).join('. '), 250),
        project_summary: a.worksWhat && [a.worksWhat, `Cost ${showAnswer({ type: 'money', id: 'worksCost' }, a)}`, `Value afterwards ${showAnswer({ type: 'money', id: 'worksValue' }, a)}`, `Planning: ${a.planning}`, a.units && `Units: ${a.units}`].filter(Boolean).join('. '),
        investment_experience: a.worksBefore && `Done a similar project before: ${a.worksBefore}`,
        notes: ['Web enquiry: Tell us what you need', ...flags(a), '', answersAsText(a)].join('\n'),
    };
    Object.keys(out).forEach((k) => { if (out[k] === '' || out[k] === null || out[k] === undefined || out[k] === false) delete out[k]; });
    return out;
};
