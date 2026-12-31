// The text of the main bridging loans page, /funding-solutions/bridging-loans.
// It is the one page meant to answer "bridging loans", "what is a bridging
// loan", "how do they work", "who can get one" and "what do they cost". Ten
// articles that covered the same ground were forwarded here on 26 December 2026,
// so add to this page instead of publishing another introduction.
//
// Same shape as the sections in loanTypes.js. Figures are the approved panel
// ones; loans come from deals.js. The cost example is the calculator's own sum.
export const GUIDE_UPDATED = '2026-12-31';

export const BRIDGING_GUIDE = {
    sections: [
        { h: 'Bridging loans at a glance', p: ['These are the ranges across the lenders on our panel, as of September 2026. They aren’t a quote. What you’d be offered depends on the property, the amount and how you’ll repay.'], ul: [
            '<strong>Loan size:</strong> £50,000 to £30 million',
            '<strong>Interest:</strong> from 0.45% a month',
            '<strong>How much of the property’s value you can borrow:</strong> up to 70%',
            '<strong>Length:</strong> usually 3 to 24 months',
            '<strong>Security:</strong> a property or land you own or are buying',
            '<strong>Lenders on our panel:</strong> more than 50',
        ] },
        { h: 'What is a bridging loan?', p: [
            'A bridging loan is a short-term loan secured on property. It covers the gap between needing money now and having it later, for example when a property sells or a mortgage comes through. You repay the whole amount at the end, not a bit at a time.',
            'Because the loan is short and secured, the lender looks mainly at the property and at how you’ll pay the loan back. That is why it can be arranged faster than most mortgages, and why it costs more.',
            'You’ll also see it called bridging finance, a bridge loan or short-term property finance. They all mean the same thing.',
        ] },
        { h: 'How does a bridging loan work?', p: ['Most cases follow the same order. The valuation and legal work usually take the longest.'], steps: [
            ['First call', 'You tell us about the property, how much you need, when you need it and how you’ll repay. We’ll say whether a bridging loan looks right.'],
            ['Terms', 'We take your case to lenders who’d consider it. You see the rate, the fees and the total you’d repay before you decide.'],
            ['Valuation', 'The lender has the property valued. This sets how much you can borrow.'],
            ['Legal work', 'Solicitors for you and the lender check the title and prepare the paperwork.'],
            ['Completion', 'The money is sent to your solicitor and the lender’s charge is registered against the property.'],
            ['Repayment', 'You sell, move to a mortgage or use other money to pay off the loan, with any interest that has built up.'],
        ] },
        { h: 'Who can get a bridging loan?', p: ['Landlords, homeowners, property investors, developers and limited companies can all apply. Lenders want to see three things.'], ul: [
            '<strong>Enough value in the property.</strong> If the most you can borrow is 70% of its value, you need the other 30% as a deposit or as equity. You can sometimes use a second property to make up the difference.',
            '<strong>A realistic way to repay.</strong> Lenders call this your exit. It’s usually a sale or a mortgage, and they’ll ask for proof.',
            '<strong>A property they’re happy to lend on.</strong> Many will accept homes that need work, empty buildings, shops with flats above and land, which a normal mortgage lender may turn down.',
        ], after: [
            'Your income matters less than it does for a mortgage, unless you’ll be paying the interest each month. <a href="/insights/bridging-lenders-no-credit-check-uk">Bad credit</a> doesn’t rule you out either. Lenders will ask what happened and check it won’t stop you repaying, which matters most if you plan to move to a mortgage.',
        ] },
        { h: 'What can you use one for?', p: ['Each of these has its own page with more detail.'], ul: [
            '<a href="/bridging-loans/stop-repossession">Stopping a repossession</a>, or dealing with a receiver',
            '<a href="/bridging-loans/refinance">Refinancing</a> a mortgage or bridging loan that is ending, or raising money from property you own',
            '<a href="/bridging-loans/auction">Buying at auction</a>, where you usually have 28 days to complete',
            '<a href="/bridging-loans/broken-chain">Fixing a broken chain</a>, or buying your next home before you’ve sold',
            '<a href="/bridging-loans/refurbishment">Refurbishing a property</a> that a mortgage lender won’t accept as it stands',
            '<a href="/bridging-loans/probate">Probate</a>, when tax or repairs need paying before a home is sold',
            '<a href="/bridging-loans/building-and-conversion">Building or converting</a>, including finishing or selling a development',
        ], after: [
            'Two of these have a fuller guide of their own: <a href="/bridging-loans/refurbishment">refurbishment finance</a> for a property that needs work before a mortgage lender will accept it, and <a href="/insights/commercial-bridging-loan-uk">commercial bridging finance</a> for shops, offices, warehouses and mixed-use buildings.',
        ] },
        { h: 'How much does a bridging loan cost?', p: ['Interest is charged by the month, and there are fees on top. Compare the total you’d repay, not only the monthly rate.'], ul: [
            '<strong>Interest:</strong> typically 0.45% to 1.5% a month. You can pay it monthly, have it taken from the loan at the start, or pay it all at the end.',
            '<strong>Arrangement fee:</strong> typically 1% to 2% of the loan, usually added to it.',
            '<strong>Valuation fee:</strong> depends on the property and its value. You normally pay this before the loan completes.',
            '<strong>Legal fees:</strong> you usually pay the lender’s solicitor as well as your own.',
            '<strong>Exit fee:</strong> some lenders charge one when you repay. Ask before you agree to anything.',
        ], after: [
            '<strong>An example.</strong> Say you need £250,000 for 12 months at 0.75% a month, with a 2% arrangement fee, £2,500 for the valuation and legal work, and the interest paid at the end. The loan would be £257,653 once the fees are added. Interest would come to £24,170, so you’d repay £281,823. The total cost is £31,823.',
            'You can put in your own figures with the <a href="#calculator">calculator further down this page</a>.',
        ] },
        { h: 'How long does it take?', p: [
            'Some straightforward cases complete in 7 to 14 days. Many take longer. Three loans we arranged recently took 32, 37 and 44 days from start to finish.',
            'Delays usually come from the valuation, missing paperwork or a problem with the title. You can save time by having your ID, the property details, proof of how you’ll repay and a solicitor who knows bridging loans ready at the start.',
        ] },
        { h: 'Recent loans we’ve arranged', deals: [
            'Two properties in receivership, London',
            'Facing repossession, Manchester',
            'Refinancing 11 properties, Birmingham',
        ], after: ['Every case is different, so please don’t read these times as a promise.'] },
        { h: 'The types of bridging loan', ul: [
            '<strong>First charge or second charge.</strong> A first charge is the main loan on a property. A second charge sits behind a mortgage you already have, so you can raise money without replacing it.',
            '<strong>Open or closed.</strong> A closed loan has a fixed repayment date, for example because contracts have been exchanged on a sale. An open loan has no fixed date, but it still has a final deadline.',
            '<strong>Regulated or unregulated.</strong> A loan is normally regulated if it’s secured on a home that you or a close relative live in or will live in. Loans on buy-to-lets and business property usually aren’t, so you have fewer protections.',
        ] },
        { h: 'What are the risks?', p: [
            'The property is the lender’s security, so you could lose it if you can’t repay. The most common problem is a sale or a mortgage that takes longer than planned. After the end date, a lender can charge a higher rate and extra fees, and can take action to get its money back.',
            'Allow more time than you think you’ll need, and have a second way to repay. If your plan depends on a mortgage, check that you’d qualify for it before you take the bridging loan.',
        ] },
        { h: 'What else could you use?', p: ['A bridging loan isn’t always the best answer, and we’ll tell you if we think something else would cost you less.'], ul: [
            '<strong>A normal mortgage or remortgage</strong> is usually cheaper if you have the time and the property qualifies.',
            '<strong>More borrowing from your current lender</strong> can avoid new legal costs.',
            '<strong><a href="/funding-solutions/development-finance">Development finance</a></strong> often suits a building project better, because the money is released in stages.',
            '<strong>Waiting or selling</strong> costs nothing in interest. It’s worth asking whether the purchase is worth the price of the loan.',
        ] },
        { h: 'Why use a broker?', p: [
            'Bridging lenders differ in what they’ll accept, how quickly they work and what they charge. Some only deal with brokers. We compare the lenders on our panel, explain the full cost and deal with the lender for you.',
            'Boxx Finance is a broker, not a lender. We’re based in Coatbridge, work across the UK and are a member of the <a href="https://nacfb.org/" target="_blank" rel="noopener noreferrer">National Association of Commercial Finance Brokers</a>.',
        ] },
        { h: 'If it’s your own home', p: [
            'Loans secured on a home you live in are normally regulated. These are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273), which you can check on the <a href="https://register.fca.org.uk/" target="_blank" rel="noopener noreferrer">Financial Services Register</a>. Your home may be repossessed if you don’t keep up repayments or repay the loan at the end of its term.',
        ] },
    ],
    faqs: [
        ['What is a bridging loan in simple terms?', 'It’s a short-term loan secured on property. It gives you money now and you repay it in one go later, usually by selling a property or moving to a mortgage.'],
        ['How much can I borrow with a bridging loan?', 'Lenders on our panel offer from £50,000 to £30 million. Most will lend up to 70% of the property’s value.'],
        ['Do I need a deposit for a bridging loan?', 'Usually, yes. If a lender offers 70% of the property’s value, you need to cover the other 30% with cash or with equity in another property.'],
        ['How quickly can I get a bridging loan?', 'Some straightforward cases complete in 7 to 14 days, but many take longer. Three loans we arranged recently took 32, 37 and 44 days.'],
        ['Do I have to make monthly payments?', 'Not always. You can pay the interest each month, have it taken from the loan at the start, or pay it all at the end. Paying at the end usually costs the most overall.'],
        ['Can I get a bridging loan with bad credit?', 'Often, yes. Lenders look mainly at the property and how you’ll repay. They’ll still check your credit history and ask about arrears, defaults or court judgments.'],
        ['Can I get a bridging loan without proof of income?', 'Sometimes. If the interest is paid at the end and you’re repaying the loan by selling, your income matters less. If you’re moving to a mortgage, the lender will want to know that you’d qualify.'],
        ['Are bridging loans regulated?', 'Some are. A loan secured on a home that you or a close relative live in, or will live in, is normally regulated. Loans on buy-to-lets and business property usually aren’t.'],
        ['What happens if I can’t repay on time?', 'Speak to the lender before the end date. They may agree to an extension, but they can also charge a higher rate and take action to sell the property.'],
        ['Is a bridging loan a good idea?', 'It can be if you need money quickly and know how you’ll repay it. If you can get a mortgage in time, that will usually cost less.'],
    ],
};
