// The "what do you need the money for?" pages at /bridging-loans/<slug>.
//
// These are service pages: what we arrange, what we need from you, how it runs
// and when it is the wrong loan. The guides in /insights answer the wider
// questions, and each page links to the ones on its own subject. Keep that
// split, or the pages start competing with our own articles in search.
//
// No quoted rates, deals or timescales beyond what the bridging loans page
// already states. A section's `deals` are titles from data/deals.js, which holds
// real loans only. scripts/generate-sitemap.js and generate-llms-txt.js import
// this file, so it must stay plain JavaScript with no imports or JSX.

// Listed in this order on the homepage, in the footer and under every article:
// most important to the business first, not alphabetical.
export const LOAN_TYPES = [
    {
        slug: 'stop-repossession',
        name: 'Stopping a repossession',
        purpose: 'Stopping a repossession',
        line: 'Buy time to sell or refinance. The sooner you ring, the better.',
        image: '/images/site/use-5.webp',
        position: '55%',
        hero: '/images/hero/loan-stop-repossession.webp',
        title: 'Bridging loans to stop a repossession',
        metaTitle: 'Stop a Repossession: Bridging Loans for Landlords',
        metaDescription: 'Had a letter, a court date or a receiver appointed? Find out whether a bridging loan could clear the arrears and give you time to sell or refinance. Ring today.',
        lead: 'If your lender is taking action, a bridging loan can sometimes pay them off and give you time to sell or refinance on your own terms. Ring us as early as you can.',
        sections: [
            { h: 'Where are you now?', p: ['What can be done depends on how far things have gone.'], ul: [
                '<strong>Arrears or letters.</strong> You have the most options here, and some of them don’t involve borrowing.',
                '<strong>Court action has started.</strong> There’s still time, but we need the hearing date and the papers straight away.',
                '<strong>A receiver has been appointed.</strong> This happens with buy-to-let and commercial property, and can happen without a court hearing. The full balance normally has to be repaid to end it.',
                '<strong>A sale is already under way.</strong> It gets very hard once contracts have been exchanged. Ring us now if you’re close to that point.',
            ] },
            { h: 'People we’ve helped', p: ['These are two recent loans we arranged for people whose lender had already taken action.'], deals: [
                'Two properties in receivership, London',
                'Facing repossession, Manchester',
            ], after: ['The time each one takes depends on the property, the legal work and how quickly the paperwork arrives, so please don’t read these as a promise. They do show why it’s worth ringing before the last few weeks.'] },
            { h: 'How long have you got?', p: [
                'For a home in England or Wales, the lender has to go to court before it can repossess. These are the usual stages. Scotland and Northern Ireland have their own rules.',
            ], steps: [
                ['Letters', 'The lender has to tell you what you owe and consider any reasonable offer you make. This is the best time to ring us, and to ask them for an arrangement.'],
                ['Court claim', 'You’re sent a defence form and a hearing date. Fill in the form and go to the hearing. If you don’t attend, the judge is likely to side with the lender.'],
                ['Court order', 'An outright order usually takes effect 28 days after the hearing. A suspended order lets you stay as long as you make the payments it sets out.'],
                ['Eviction date', 'You can ask the judge to delay the eviction, but they don’t have to agree. A new loan at this stage is a race against the date, and it isn’t always possible.'],
            ], after: [
                '<a href="https://www.gov.uk/repossession" target="_blank" rel="noopener noreferrer">GOV.UK</a> explains each stage, and free legal advice may be available on the day of the hearing.',
                'Buy-to-let and commercial property can move faster. If the mortgage terms allow it, the lender can appoint a receiver to collect the rent or sell, often without going to court. Our guide to <a href="/insights/stopping-an-lpa-receiver-sale-on-a-buy-to-let">stopping a receiver’s sale</a> covers what happens next.',
            ] },
            { h: 'What the loan does', p: [
                'It repays the lender that’s taking action, along with the arrears and their costs. You then have a set period, usually several months, to sell the property at a proper price or refinance it.',
                'It works when there’s enough equity in the property, or in another one you own, and a realistic way to repay at the end. <a href="/insights/bridging-lenders-no-credit-check-uk">Missed payments or a CCJ</a> don’t rule you out, because the lender is mainly looking at the property and your plan.',
                'The interest can often be added to the loan instead of being paid each month, which helps if money is already tight. It does mean you owe more at the end, so we’ll show you the full amount to repay before you decide.',
            ] },
            { h: 'How you’d pay it back', p: ['This is the first thing a lender will ask, and it’s the part we’ll spend most time on with you.'], ul: [
                '<strong>Sell the property.</strong> You choose the agent and the asking price, and don’t have to take whatever a forced sale brings.',
                '<strong>Move to a normal mortgage.</strong> This can work once the arrears are cleared, but recent missed payments narrow the choice. We’ll check it looks realistic before you take the loan.',
                '<strong>Sell something else.</strong> Another property, land or a business sale can repay the loan and leave you with the one you want to keep.',
                '<strong>Use money that’s on its way.</strong> An inheritance or a sale that’s already agreed may count if there’s paperwork to prove it.',
            ] },
            { h: 'If you’re a landlord with other properties', p: [
                'A problem with one property can spread. Some mortgages let the lender act on every property you have with them when one falls behind, so check your paperwork early or send it to us.',
                'Owning more than one also gives you more ways to fix it. We may be able to raise the money against a property that has plenty of equity, or use several together, and clear the one in trouble. Our guide to <a href="/insights/one-property-in-arrears-protecting-the-rest-of-the-portfolio">protecting the rest of your portfolio</a> goes through this.',
            ] },
            { h: 'What happens, week by week', p: [
                'On the first call you tell us what’s happened, what’s owed and any deadline, and we’ll tell you whether a loan looks possible. Once you’ve accepted a lender’s offer, it takes about four weeks as a guide.',
            ], steps: [
                ['Week 1', '<strong>The valuation is booked and your solicitor starts.</strong> The new lender has the property valued, and your solicitor begins work straight away.'],
                ['Week 2', '<strong>Your solicitor speaks to your current lender.</strong> They ask for the eviction or sale to be put on hold while the new loan is arranged. The legal checks on the property get under way.'],
                ['Week 3', '<strong>The legal work carries on.</strong> The two sides’ solicitors work through the remaining questions. Quick replies from you help most here.'],
                ['Week 4', '<strong>The loan completes.</strong> Your current lender is repaid, and you can get on with selling or refinancing.'],
            ], after: [
                'Every case is different, and some take longer. Your current lender or the court decides whether an eviction is put on hold, so keep going to any hearings and tell us about new letters the day they arrive.',
            ] },
            { h: 'When it’s the wrong answer', p: [
                'A bridging loan normally costs more than the mortgage it replaces. If there isn’t a clear way to repay it, it can leave you worse off, and we’ll tell you if that’s how it looks.',
                'Speak to your lender first and ask what arrangement they’d accept. Free, independent help is available from <a href="https://www.stepchange.org/" target="_blank" rel="noopener noreferrer">StepChange</a>, <a href="https://www.nationaldebtline.org/" target="_blank" rel="noopener noreferrer">National Debtline</a> and <a href="https://www.moneyhelper.org.uk/" target="_blank" rel="noopener noreferrer">MoneyHelper</a>. If you have a court date, get legal advice as well.',
            ] },
            { h: 'What we’ll ask you for', ul: [
                'The latest letters from your lender, the court or the receiver',
                'Any deadline or hearing date',
                'The property address and what it’s worth',
                'Everything owed on it, including second charges',
                'Other property you own, with the values and balances',
                'What you want to happen: sell, refinance or keep it',
            ] },
            { h: 'If it’s your own home', p: [
                'Loans secured on a home you live in are normally regulated. These are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273). Your home may be repossessed if you don’t keep up repayments or repay the loan at the end of its term.',
            ] },
        ],
        faqs: [
            ['Can a bridging loan stop a repossession after a court order?', 'Sometimes, if there’s enough equity and enough time to complete before the eviction or sale. The loan has to repay what’s owed in full or satisfy the lender. Send us the order straight away and get legal advice alongside.'],
            ['Can I get one with mortgage arrears and bad credit?', 'Often, yes. Lenders on our panel will look at arrears, defaults and county court judgments. What matters most is the equity in the property and how the loan will be repaid.'],
            ['Can it remove an LPA receiver from my buy-to-let?', 'If the loan repays the lender that appointed the receiver in full, along with their costs, the appointment normally comes to an end. Speed matters, because the receiver can sell the property in the meantime.'],
            ['How quickly can a bridging loan to stop a repossession be arranged?', 'Two recent loans we arranged took 32 days for a landlord with a receiver appointed and 37 days for a homeowner facing repossession. Some take less time and some take more, depending on the valuation, the legal work and how quickly the papers arrive.'],
            ['Should I still talk to my current lender?', 'Yes. Keep talking to them, keep paying what you can and tell them you’re arranging finance. They don’t have to wait, but evidence of a real plan can help. Always go to any court hearing, even if a loan is being arranged.'],
            ['Will you tell me if it won’t work?', 'Yes. If there isn’t enough equity or a realistic way to repay, we’ll say so on the first call so that you can spend the time you have on something else.'],
        ],
        guides: ['stopping-an-lpa-receiver-sale-on-a-buy-to-let', 'buy-to-let-mortgage-arrears-what-happens-and-how-far-it-goes', 'one-property-in-arrears-protecting-the-rest-of-the-portfolio', 'repossession-risk-by-region'],
    },
    {
        slug: 'refinance',
        name: 'Refinancing',
        purpose: 'Refinancing',
        line: 'Repay a loan that’s ending, or raise money on property.',
        image: '/images/site/use-refinance.webp',
        position: '50%',
        hero: '/images/hero/loan-refinance.webp',
        title: 'Bridging loans for refinancing property',
        metaTitle: 'Refinance With a Bridging Loan: Landlords & Owners',
        metaDescription: 'Mortgage or bridging loan ending? Find out whether a new bridging loan could repay it, or raise money from property you own, while you sell or remortgage.',
        lead: 'If a loan is coming to an end, or you need to raise money against property you own, a bridging loan can repay what’s owed and give you time to sell or move to a longer mortgage.',
        sections: [
            { h: 'When people refinance with a bridging loan', p: ['Most people who refinance move straight to another mortgage. A bridging loan is for when that can’t happen yet, or can’t happen in time.'], ul: [
                '<strong>Your bridging loan is running out.</strong> The sale or the works have taken longer than planned and the lender wants its money back.',
                '<strong>An interest-only mortgage has ended.</strong> The full balance is due and you need time to sell or arrange something longer.',
                '<strong>A mortgage lender has said no for now.</strong> The property needs work, a tenant or paperwork sorting out before it qualifies.',
                '<strong>You want to raise money.</strong> You own property with equity in it and need cash for a purchase, some works or a tax bill.',
                '<strong>You have several properties to move at once.</strong> One loan can repay different lenders while you arrange longer-term mortgages.',
            ] },
            { h: 'A landlord we’ve helped', p: ['This is a recent loan we arranged for a landlord with a larger portfolio.'], deals: [
                'Refinancing 11 properties, Birmingham',
            ], after: ['More properties means more valuations and more legal work, so every case takes its own time. Please don’t read this as a promise.'] },
            { h: 'If your current loan is about to end', p: [
                'Ring us before the end date, ideally two or three months before. Once a loan runs past its term the lender can charge a higher rate and extra fees, and may start action to get its money back.',
                'Ask your current lender about an extension as well. If they’ll give you the time you need at a fair price, that can be cheaper than a new loan, and we’ll tell you if we think so.',
                'A new lender will want to know why the first loan wasn’t repaid on time. A slow sale or a delayed build is a common answer. What they need to see is a plan that works this time.',
                'If your lender has already started court action or appointed a receiver, see our page on <a href="/bridging-loans/stop-repossession">stopping a repossession</a> and ring us today.',
            ] },
            { h: 'Raising money from property you own', p: [
                'There are two ways to do it, and the right one usually depends on the mortgage you have now.',
            ], ul: [
                '<strong>Replace the mortgage.</strong> The new loan repays your current lender and you receive the rest. Check for an early repayment charge first.',
                '<strong>Leave it in place.</strong> A second charge loan sits behind your mortgage, so you keep the rate you have. Your current lender normally has to agree.',
            ], after: ['How much you can raise depends on the property’s value, what’s already owed on it and how you’ll repay the loan.'] },
            { h: 'How you’d pay it back', p: ['A bridging loan is short, so you need a way out of it from the start.'], ul: [
                '<strong>Move to a longer mortgage.</strong> We’ll look at what a mortgage lender is likely to ask for, such as the rent, the condition of the property and <a href="/insights/bridging-lenders-no-credit-check-uk">your credit history</a>, before you take the bridging loan.',
                '<strong>Sell the property.</strong> You’ll need a realistic price and enough time for a buyer to complete.',
                '<strong>Sell another property.</strong> This can clear the loan and leave you with the ones you want to keep.',
            ] },
            { h: 'How it works', steps: [
                ['First call', 'You tell us what’s owed, who to and when it’s due. We’ll tell you whether a bridging loan looks like the right answer.'],
                ['Terms', 'We take your case to lenders who’d consider it, then go through the cost and the full amount you’d repay.'],
                ['Valuation and legal work', 'Each property is valued. Your solicitor asks your current lender for the exact figure needed to repay them.'],
                ['Completion', 'Your old loan is repaid from the new one, and anything left over comes to you.'],
            ] },
            { h: 'What we’ll ask you for', ul: [
                'A recent statement for each loan being repaid, and the date it ends',
                'The address and rough value of each property',
                'Tenancy agreements and the rent, if it’s let',
                'Any other loans secured on the property',
                'What you need the extra money for, if you’re raising some',
                'How and when you plan to repay the new loan',
            ] },
            { h: 'When we’d tell you not to', p: [
                'If you can get a normal mortgage in time, that will usually cost less, and you should do that. A bridging loan also isn’t the answer if it only puts off a problem, because the interest and fees use up your equity while you wait.',
                'If you’re already struggling with payments, speak to your lender first. <a href="https://www.moneyhelper.org.uk/" target="_blank" rel="noopener noreferrer">MoneyHelper</a> and <a href="https://www.stepchange.org/" target="_blank" rel="noopener noreferrer">StepChange</a> give free, independent help.',
            ] },
            { h: 'If it’s your own home', p: [
                'Loans secured on a home you live in are normally regulated. These are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273). Your home may be repossessed if you don’t keep up repayments or repay the loan at the end of its term.',
            ] },
        ],
        faqs: [
            ['Can I refinance one bridging loan with another?', 'Yes, if there’s enough equity and a realistic way to repay the new loan. The new lender will ask why the first one is still outstanding. Compare the cost with an extension from your current lender before you decide.'],
            ['Can I refinance several properties with one loan?', 'Often, yes. A lender can take several properties as security for one loan. We recently arranged £3.75m for a landlord refinancing 11 properties in Birmingham, which took 44 days.'],
            ['My interest-only buy-to-let mortgage has ended. What can I do?', 'Speak to your lender straight away, because some will give you extra time. If you plan to sell or remortgage but can’t do it soon enough, a bridging loan may be able to repay the balance in the meantime.'],
            ['Can I raise money without losing my current mortgage rate?', 'Possibly. A second charge loan sits behind your existing mortgage, so that mortgage stays as it is. Your current lender normally has to agree, and you’d have two loans to repay.'],
            ['Can I refinance with bad credit?', 'Often, yes. Lenders on our panel will look at arrears, defaults and county court judgments. They’ll still need to see how you’ll repay the loan, and past credit problems can limit which mortgages you could move to afterwards.'],
        ],
        guides: ['refinancing-a-bridging-loan', 'bridging-loan-vs-remortgage', 'interest-only-buy-to-let-mortgages-uk-data', 'bridging-loan-to-release-equity-quickly-uk', 'refinancing-an-hmo-onto-a-term-mortgage-after-conversion'],
    },
    {
        slug: 'auction',
        name: 'Buying at auction',
        purpose: 'Buying at auction',
        line: 'Get the money in place before your completion date.',
        image: '/images/site/use-19.webp',
        position: '60%',
        hero: '/images/hero/loan-auction.webp',
        title: 'Bridging loans for buying at auction',
        metaTitle: 'Auction Bridging Loans: Get Terms Before You Bid',
        metaDescription: 'Bidding on a property? Send us the lot and we’ll tell you what a lender is likely to offer before auction day, then get the loan completed before your deadline.',
        lead: 'Send us the lot you’re looking at and we’ll tell you what you could borrow before you bid. If you’ve already won it, ring us today.',
        sections: [
            { h: 'Before you bid, or after you’ve won', p: [
                'The best time to talk to us is before the auction. We can look at the lot, the guide price and your deposit, and tell you which lenders would consider it. You then bid knowing your limit.',
                'If the hammer has already fallen, we can still help, but the clock is running. In a traditional auction you normally exchange contracts on the day, pay a 10% deposit and have 28 days to complete. Miss that date and you can lose the deposit and be charged for the seller’s losses.',
                'Online auctions often work differently. Under the modern method you usually pay a reservation fee and get longer to complete, commonly 56 days. The legal pack says which rules apply to your lot.',
            ] },
            { h: 'What lenders will consider', p: [
                'Auction lots are often there for a reason. Bridging lenders will look at properties a mortgage lender turns down, including:',
            ], ul: [
                'Houses and flats with no working kitchen or bathroom',
                'Properties with sitting tenants',
                'Short leases and mixed-use buildings',
                'Repossessions and probate sales',
                'Land and buildings with planning potential',
            ], after: ['Some problems stop any lender, such as a title that can’t be registered or access that doesn’t legally exist. That’s why we ask for the legal pack early.'] },
            { h: 'What we’ll ask you for', ul: [
                'The lot number or a link to the listing',
                'The legal pack, if you have it',
                'Your maximum bid, or the price you paid',
                'How much you’re putting in, and where it’s coming from',
                'What you’ll do with the property, and how you’ll repay the loan',
                'Photo ID and proof of address',
            ] },
            { h: 'How the 28 days get used', steps: [
                ['Day one', 'We agree terms with a lender and you instruct a solicitor who knows auction purchases. Choose one before you bid if you can.'],
                ['First week', 'The valuation is booked and the solicitor starts on the legal pack.'],
                ['Middle weeks', 'The lender’s solicitor raises questions. Quick answers from you make the biggest difference here.'],
                ['Final week', 'You sign, the lender sends the money and your solicitor completes.'],
            ], after: ['In some cases a loan can complete in 7 to 14 days, subject to the valuation and legal work. We’d still never tell you to leave it that late.'] },
            { h: 'When we’d tell you not to bid', p: [
                'We’ll say so if the numbers don’t work: if the property would be hard to sell or refinance, if the works would use up your profit, or if you’d need a bigger loan than lenders will offer. It’s better to hear that before auction day.',
            ] },
        ],
        faqs: [
            ['Can I get a bridging loan agreed before the auction?', 'You can get indicative terms before you bid. The loan itself is only confirmed once the lender has valued the property and its solicitor is happy with the title, so read the legal pack and leave yourself some room.'],
            ['Do I need the 10% deposit in cash?', 'Usually yes. The deposit is paid on the day of a traditional auction, before any loan completes, so you need that money available. If you own another property, tell us, as a lender may take that into account.'],
            ['Can I borrow the full purchase price?', 'Not usually against the auction property alone. It can be possible if you offer another property as extra security. You would still need the money for the deposit, fees and tax.'],
            ['How do I repay an auction bridging loan?', 'Most people either do the property up and sell it, or refinance onto a buy-to-let or residential mortgage once it meets the lender’s requirements.'],
        ],
        guides: ['auction-finance-28-days-uk', 'how-to-finance-auction-property-uk', 'bought-at-auction-and-my-mortgage-wont-complete-in-time'],
    },
    {
        slug: 'broken-chain',
        name: 'Broken chain',
        purpose: 'Broken chain',
        line: 'Buy your next home before your old one has sold.',
        image: '/images/site/use-1.webp',
        position: '50%',
        hero: '/images/hero/loan-broken-chain.webp',
        title: 'Bridging loans for a broken property chain',
        metaTitle: 'Chain Break Bridging Loans: Buy Before You Sell',
        metaDescription: 'Buyer pulled out, or found your next home too soon? See how a bridging loan lets you complete now and repay when your old home sells. Talk it through for free.',
        lead: 'Your buyer has pulled out, or the right house has come up too soon. A bridging loan lets you complete now and repay it when your old home sells.',
        sections: [
            { h: 'How it works', p: [
                'The loan covers the gap between buying your next home and selling your current one. It’s usually secured on your current home, the new one, or both.',
                'When your old home sells, the money from the sale repays the loan. If you need a mortgage on the new place as well, we’ll look at how the two fit together at the start.',
            ] },
            { h: 'Has your sale exchanged?', p: [
                'This makes a real difference to what’s on offer.',
            ], ul: [
                '<strong>Yes, contracts are exchanged.</strong> The lender can see the date it will be repaid. This is called a closed bridge and is generally easier to arrange.',
                '<strong>No, or there’s no buyer yet.</strong> This is an open bridge. Lenders will look hard at your asking price, how long it’s been on the market and what happens if it doesn’t sell.',
            ] },
            { h: 'What we’ll ask you for', ul: [
                'What your current home is worth, and what you owe on it',
                'The price of the home you’re buying, and your completion date',
                'Where your sale has got to, with the agent’s details',
                'What you’ll do if the sale takes longer than expected',
                'Photo ID and proof of address',
            ] },
            { h: 'What to budget for', p: [
                'Besides interest there’s an arrangement fee, a valuation and legal costs. Most people buying a home choose to have the interest added to the loan and pay it from the sale, so there’s no monthly payment while you own both.',
                'You may also have to pay the higher rate of property tax for owning two homes, and claim the extra back once the old one sells within the time limit. Your solicitor can confirm what applies to you. You can put your own figures into our <a href="/bridging-loan-calculator">bridging loan calculator</a>.',
            ] },
            { h: 'Things to try first', p: [
                'A bridging loan isn’t always the best answer. Before you commit, ask whether the seller would wait, whether your buyer’s problem can be fixed, or whether you could sell and rent for a few months. If one of those would do the job for less, we’ll tell you.',
                'If you’ll be living in the property, the loan is normally regulated. Regulated bridging loans are handled by Mark Higgins t/a Boxx Mortgages (FCA reference number 834273). Your home may be repossessed if you don’t repay a loan secured on it.',
            ] },
        ],
        faqs: [
            ['Can I get a bridging loan if I still have a mortgage?', 'Yes. The lender looks at what’s left after your mortgage is taken off the value of your home. The more equity you have, the more options there are.'],
            ['What if my old home doesn’t sell in time?', 'You’d need another way to repay, such as cutting the price, extending the loan or remortgaging. Lenders will ask about this before they agree, and so will we. If nothing works, the lender can take action against the property.'],
            ['Do I have to make monthly payments?', 'Often not. Interest can usually be added to the loan and settled when your home sells. It costs more overall than paying monthly, but it avoids paying for two homes at once.'],
            ['How fast can a chain break loan be arranged?', 'In some cases 7 to 14 days, subject to the valuation and legal work. Having a solicitor lined up and your mortgage statement to hand speeds things up.'],
        ],
        guides: ['bridging-finance-for-property-chains', 'bridging-loan-to-break-property-chain', 'closed-vs-open-bridging-loan'],
    },
    {
        slug: 'refurbishment',
        name: 'Refurbishment',
        purpose: 'Refurbishment',
        line: 'Buy and do up a property that can’t get a normal mortgage yet.',
        image: '/images/site/use-7.webp',
        position: '45%',
        hero: '/images/hero/loan-refurbishment.webp',
        title: 'Refurbishment finance',
        metaTitle: 'Refurbishment Finance and Bridging Loans UK',
        metaDescription: 'Finance to buy and improve a property, then sell or remortgage. See typical rates, how works money is paid and a worked example, then get a free quote.',
        lead: 'Buy it, do it up, then sell or remortgage. We’ll search our panel of more than 50 lenders for one that fits the property and the works.',
        sections: [
            { h: 'Refurbishment finance at a glance', p: [
                'Refurbishment finance is a short-term loan that helps you buy a property, improve it, or both. You repay it by selling the property or moving to a longer-term mortgage. It’s usually arranged as a bridging loan.',
                'Boxx Finance is a broker, not a lender.',
            ], table: {
                head: ['Feature', 'Typical range'],
                rows: [
                    ['Loan size', '£50,000 to £30 million'],
                    ['Interest', '0.45% to 1.5% a month'],
                    ['Loan against current value', 'Up to 70%'],
                    ['Loan against finished value', 'Up to 70%'],
                    ['Term', '3 to 24 months'],
                    ['Arrangement fee', '1% to 2% of the loan'],
                ],
            }, after: [
                'These are guide figures, not a quote. What you’re offered depends on the property, the works and how you’ll repay.',
            ] },
            { h: 'Who it’s for', p: [
                'Most of these loans go to landlords and investors buying a property that a mortgage lender won’t accept yet. It may have no working kitchen or bathroom, have damp or roof problems, or have stood empty.',
                'The loan lets you buy the property and can help pay for the works. You can also borrow against a property you already own to improve it.',
            ] },
            { h: 'Light or heavy refurbishment?', p: [
                'Lenders sort projects into two main groups. The group affects which lenders will consider you, what they charge and how they pay out the works money.',
            ], table: {
                head: ['', 'Light refurbishment', 'Heavy refurbishment'],
                rows: [
                    ['Typical works', 'Kitchens, bathrooms, rewiring, heating, plastering, decorating', 'Removing load-bearing walls, extensions, loft conversions, changing a house into an HMO'],
                    ['Structure or planning', 'Usually no structural changes or planning permission', 'Usually involves one or both'],
                    ['Works money', 'Sometimes paid at the start', 'Usually paid in stages'],
                    ['Cost', 'Usually lower', 'Usually higher'],
                ],
            }, after: [
                'If you’re adding units or changing what the building is used for, see <a href="/bridging-loans/building-and-conversion">building and converting</a>. For shared houses, read our guide to <a href="/insights/bridging-loans-for-hmo-conversion">bridging loans for HMO conversions</a>.',
            ] },
            { h: 'How the works money is paid', p: [
                'For lighter jobs, some lenders pay everything at the start. For bigger ones, the works money is normally held back and released in stages, after a surveyor confirms each stage is done.',
                'That means you often pay the builder first and claim the money back. You’ll need enough cash to cover the first stage, and we’ll work that out with you before you commit.',
            ] },
            { h: 'What it costs', p: [
                'You’ll pay interest and an arrangement fee, plus valuation and legal costs. On staged projects, you may also pay for the surveyor’s visits. Interest can often be added to the loan, so you may not have to make monthly payments.',
                'Here is an example of a landlord buying a run-down house, improving it and remortgaging after 9 months:',
            ], table: {
                head: ['Item', 'Amount'],
                rows: [
                    ['Purchase price', '£160,000'],
                    ['Loan towards the purchase (70%)', '£112,000'],
                    ['Loan towards the works', '£30,000'],
                    ['<strong>Total loan</strong>', '<strong>£142,000</strong>'],
                    ['Interest at 0.9% a month for 9 months', '£11,502'],
                    ['Arrangement fee at 2%', '£2,840'],
                    ['<strong>To repay after 9 months</strong>', '<strong>£156,342</strong>'],
                    ['Value after the works', '£225,000'],
                    ['New mortgage at 75% of that value', '£168,750'],
                ],
            }, after: [
                'In this example, the new mortgage repays the bridging loan with £12,408 to spare. If the finished house were worth only £205,000, a 75% mortgage would raise £153,750, leaving the landlord £2,592 short.',
                '<em>This example is for illustration. It isn’t a real client or a quote. It assumes simple interest on the full £142,000 from the first day, with interest and the fee paid at the end. It leaves out the £48,000 deposit, tax, valuation and legal costs.</em>',
                'Try your own figures in our <a href="/bridging-loan-calculator">bridging loan calculator</a>.',
            ] },
            { h: 'Plan how you’ll repay first', p: [
                'If you’re keeping the property, the new mortgage has to work on the finished value and the rent. We check that before we look for the bridging loan. We also check whether your next lender wants you to have owned the property for a minimum time.',
                'If you’re selling, allow for the works running over and the sale taking longer than you’d like. Choosing a slightly longer term can cost less than extending the loan at the end.',
            ] },
            { h: 'What we’ll ask you for', ul: [
                'The property address and purchase price, or its value if you already own it',
                'A list of the works with costs, ideally from your builder',
                'What you expect the property to be worth afterwards, and why',
                'Any planning or building control paperwork',
                'Projects you’ve done before; a first project is fine, but tell us',
                'Whether you’ll sell or keep the property',
            ] },
            { h: 'The risks', p: [
                'The property used as security may be repossessed if you don’t repay the loan. Works can cost more or take longer than planned, and the finished property may be worth less than you hoped. Keep some money aside for this, and have a second way to repay if you can.',
            ] },
        ],
        faqs: [
            ['Can a bridging loan cover the cost of the works?', 'Yes. Some loans cover the purchase and the works, and others cover only one. How much you can borrow depends on the property’s value now, its expected value afterwards and the cost of the works.'],
            ['Can I get refurbishment finance as a first-time landlord?', 'Yes, some lenders accept first projects. They may offer you less, or prefer lighter works. A clear list of costs and a reliable builder will help.'],
            ['Can I borrow against a property I already own to do it up?', 'Yes, if there’s enough value in it. If it has a mortgage, the new loan may need to repay it, or your current lender may need to agree to a second loan.'],
            ['What happens if the works overrun?', 'Tell us early. Your lender may agree to extend the loan, but this isn’t guaranteed and usually costs more. You may also be able to move to another lender.'],
            ['Can I use it for my own home?', 'Possibly, but the loan will normally be regulated if you or a close family member live there, or plan to. Regulated bridging loans are handled by Mark Higgins t/a Boxx Mortgages (FCA reference 834273). Your home may be repossessed if you don’t keep up repayments.'],
            ['Can I use it for a shop or office?', 'Yes. See our guide to commercial bridging finance.'],
        ],
        guides: ['bridging-loan-for-refurbishment', 'short-term-finance-for-unmortgageable-property-uk', 'short-term-finance-for-property-renovation-uk', 'bridging-loans-for-hmo-conversion'],
    },
    {
        slug: 'probate',
        name: 'Probate',
        purpose: 'Probate',
        line: 'Raise money before the estate has been settled.',
        image: '/images/site/use-17.webp',
        position: '50%',
        hero: '/images/hero/loan-probate.webp',
        title: 'Bridging loans during probate',
        metaTitle: 'Probate Bridging Loans for Executors',
        metaDescription: 'Inheritance tax due, repairs needed or a family member to buy out before the house sells? Find out what can be borrowed at each stage of probate, and by whom.',
        lead: 'When the estate’s money is tied up in a house, a short-term loan can pay the tax bill, the repairs or a family member’s share.',
        sections: [
            { h: 'What people use it for', ul: [
                'Paying inheritance tax that’s due before the house can be sold',
                'Repairs and clearance, so the property sells for a fair price',
                'Buying out a brother, sister or other beneficiary who wants their share now',
                'Clearing the mortgage or debts of the person who died',
                'Avoiding a rushed sale below what the house is worth',
            ] },
            { h: 'What’s possible at each stage', p: [
                'Timing matters more here than with most loans, because someone must have the legal right to borrow against the property.',
            ], ul: [
                '<strong>Before the grant of probate.</strong> Few lenders will lend against the inherited property itself at this point. An executor or beneficiary may be able to borrow against a property they already own.',
                '<strong>After the grant.</strong> The executors can deal with the property, so more lenders will consider it.',
                '<strong>After it passes to you.</strong> Once the property is in your name, it’s treated much like any other property you own.',
            ], after: ['In Scotland the equivalent of probate is called confirmation, and the paperwork is different. Tell us where the property is and we’ll work from there.'] },
            { h: 'Inheritance tax and the six-month point', p: [
                'Inheritance tax is generally due by the end of the sixth month after the death, and some of it normally has to be paid before probate is granted. After that, HMRC charges interest.',
                'Borrowing isn’t the only way to deal with it. HMRC may accept payment straight from the bank accounts of the person who died, and tax on a property can often be paid in yearly instalments. Ask your solicitor about both first. If neither covers it, talk to us.',
            ] },
            { h: 'What we’ll ask you for', ul: [
                'The property address, its rough value and any mortgage on it',
                'Where the probate application has got to',
                'A copy of the will and the grant, if you have them',
                'Who the executors and beneficiaries are, and whether they all agree',
                'How much is needed, and by when',
                'The solicitor’s details, if one is acting',
            ] },
            { h: 'How the loan gets repaid', p: [
                'Usually from the sale of the inherited property. If you’re keeping it to live in or let out, a mortgage can repay the loan instead, and we’d check that you’re likely to get one before you borrow.',
                'Everyone with a say in the estate should know about the loan before it’s taken out. If there’s a dispute between beneficiaries, a lender will normally want that settled first.',
            ] },
        ],
        faqs: [
            ['Can I borrow before probate is granted?', 'It’s harder, but sometimes possible. Most lenders want the grant before they’ll lend against the inherited property. If you own another property with enough equity, that can often be used instead.'],
            ['Who takes out the loan, the executor or the beneficiary?', 'It depends on whose property secures it and what stage probate has reached. Executors can usually borrow for the estate once the grant is issued. Take legal advice first, because executors can be personally responsible for how the estate is managed.'],
            ['Can a bridging loan pay an inheritance tax bill?', 'Yes, that’s one of the more common uses. The loan pays HMRC and is then repaid from the sale of the property or by a mortgage on it.'],
            ['Can I buy out my siblings with a bridging loan?', 'Yes. The loan pays them their share, then you repay it by moving to a mortgage or selling another property. The lender will want everyone’s agreement in writing.'],
        ],
        guides: ['how-to-pay-an-inheritance-tax-bill-before-the-house-has-sold', 'can-i-borrow-against-a-property-ive-inherited-but-not-yet-sold', 'bridging-loan-for-inheritance', 'bridging-loan-inheritance-property'],
    },
    {
        slug: 'building-and-conversion',
        name: 'Building or converting',
        purpose: 'Building or converting',
        line: 'Funding released in stages as the work gets done.',
        image: '/images/site/use-10.webp',
        position: '75%',
        hero: '/images/hero/loan-building-and-conversion.webp',
        title: 'Bridging loans for building and conversion projects',
        metaTitle: 'Bridging Loans for Property Conversions',
        metaDescription: 'Turning a house into flats, converting a shop or adding a unit? We’ll work out whether a bridging loan or development finance suits the job, then find a lender.',
        lead: 'Turning a house into flats, converting a shop or office, or building on a plot you own. We’ll find the right type of loan first, then the lender.',
        sections: [
            { h: 'Projects this suits', ul: [
                'Splitting a house into flats, or converting one into an HMO',
                'Turning a shop, office or upper floors into homes',
                'Converting a barn or outbuilding',
                'Buying a site or building while you wait for planning permission',
                'Finishing a part-built project another lender has stepped back from',
            ] },
            { h: 'Bridging loan or development finance?', p: [
                'We’ll look at both, because the wrong one can cost you a lot.',
            ], ul: [
                '<strong>A bridging loan</strong> tends to suit a shorter job on an existing building, or buying quickly before planning is agreed.',
                '<strong><a href="/funding-solutions/development-finance">Development finance</a></strong> tends to suit ground-up building and larger schemes, where most of the money goes into construction.',
            ], after: ['Some projects use one after the other: a bridging loan to buy the site, then development finance to build.'] },
            { h: 'How staged funding works', p: [
                'The first part of the loan goes towards the purchase, or is released against a building you already own. The rest is paid in stages as the work is completed.',
                'Before each payment, a surveyor visits to check progress and what’s left to spend. You normally pay interest only on the money you’ve drawn so far. Keep enough cash aside to pay your builders between visits.',
            ] },
            { h: 'What we’ll ask you for', ul: [
                'The address, and what you paid or are paying',
                'Planning permission, or your plan to get it. Some conversions fall under permitted development',
                'Drawings and a costed schedule of works',
                'Who’s doing the building work, and their contract terms',
                'What the finished units should sell or let for, with evidence',
                'Projects you’ve completed before',
            ] },
            { h: 'Where these projects go wrong', p: [
                'Costs rise, building control asks for changes, and sales take longer than planned. Lenders expect to see a contingency in your figures, and so do we.',
                'Allow time at the end as well. If you’re keeping the building, each unit may need its own title or lease before a mortgage lender will refinance it.',
            ] },
        ],
        faqs: [
            ['Can I get a bridging loan without planning permission?', 'Yes, to buy a site or building while you apply. The lender will look at what the property is worth today, without planning, and at how you’d repay if permission is refused.'],
            ['Can I borrow all of the building costs?', 'Some lenders will fund the full cost of the works if the purchase price and the finished value support it. You’ll still need money for the deposit, fees and the gaps between stage payments.'],
            ['Do I need experience?', 'It helps. For a first project, lenders prefer something modest with an experienced builder and a professional team behind it.'],
            ['What happens when the project is finished?', 'You sell the units or refinance onto a longer-term mortgage. If sales are slow, a separate loan can sometimes repay the first one and give you more time to sell.'],
        ],
        guides: ['bridging-loan-vs-development-finance', 'bridging-loans-for-hmo-conversion', 'bridging-finance-for-permitted-development', 'developer-finance-for-conversion-projects-uk', 'how-does-development-finance-drawdown-work'],
    },
];

export const loanTypeBySlug = (slug) => LOAN_TYPES.find((t) => t.slug === slug) || null;

// Which of these pages an article belongs with, so the guides link back to
// the page that arranges the loan. First match wins.
const ARTICLE_PATTERNS = [
    ['auction', /auction/i],
    // Buying at a receiver's sale is a purchase, not a way to stop one.
    ['stop-repossession', /repossess|arrears|receiver(?!['’]?s['’]?[ -]sale)|\blpa\b/i],
    ['probate', /probate|inherit/i],
    // Buying first and remortgaging later is a purchase.
    ['refinance', /^(?!.*\bbuy(?:ing)?\b(?!-to-let| to let)).*(?:(?<!asset[ -])refinanc|remortgag|\bre-?bridg|releas\w* equity|equity release)/i],
    ['broken-chain', /chain|before (?:you )?sell|buy before|downsiz/i],
    ['building-and-conversion', /conver|develop|ground[- ]up|self[- ]build|planning/i],
    ['refurbishment', /refurb|renovat|unmortgage|uninhabitable/i],
];

export const loanTypeForText = (text) => {
    const hit = ARTICLE_PATTERNS.find(([, re]) => re.test(text || ''));
    return hit ? loanTypeBySlug(hit[0]) : null;
};

// Older articles that clearly belong with a page but whose titles don't say so.
const ARTICLES_BY_HAND = {
    'stop-repossession': [
        'bridging-finance-to-avoid-losing-property',
    ],
    'refinance': [
        'early-repayment-bridging-loan',
        'extending-a-bridging-loan',
        'bridging-loan-exit-fee',
        'bridging-loan-default-consequences',
        'bridging-finance-defaults-uk',
        'bridging-loan-for-divorce-settlement',
        'raising-business-capital-against-a-rental-property-you-already-own',
        'using-a-second-charge-loan-to-fund-epc-upgrades-on-a-rental',
    ],
    'auction': [
        'bridging-loan-receivers-sale',
        'bridging-loan-property-administration',
        'bridging-loan-forced-sale',
    ],
    'broken-chain': [
        'my-buyer-pulled-out-can-i-still-buy-my-next-house',
        'seller-wont-wait-for-my-sale-to-complete-what-now',
        'bridging-loan-sell-before-you-buy-uk',
        'bridging-loan-upsizing',
    ],
    'refurbishment': [
        'bridging-loan-property-below-mortgage-threshold',
        'finance-for-property-without-kitchen-uk',
        'can-you-get-a-mortgage-on-a-house-with-no-kitchen-or-bathroom',
        'short-term-loan-property-no-running-water-uk',
        'bridging-loan-derelict-property-uk',
        'bridging-finance-property-in-poor-condition-uk',
        'bridging-loan-japanese-knotweed',
        'bridging-loan-asbestos-property',
        'bridging-loan-listed-building-uk',
        'brr-strategy-bridging-finance-uk',
        'bridging-loan-property-flip',
        'bridging-finance-for-buy-to-let',
        'bridging-loan-to-buy-then-remortgage',
        'cash-buyers-only-what-does-it-mean-and-how-to-buy-anyway',
        'student-hmo-property-what-landlords-need-to-know-about-funding',
    ],
    'building-and-conversion': [
        'bridging-loan-for-land-purchase',
        'bridging-loan-for-change-of-use',
        'bridging-loan-drawdown-facility',
        'bridging-finance-for-construction-companies',
        'hmo-licensing-rules-and-how-they-affect-your-finance-options',
        'how-hmo-commercial-valuation-changes-what-you-can-borrow',
    ],
};
const handPicked = new Map(Object.entries(ARTICLES_BY_HAND).flatMap(([type, slugs]) => slugs.map((slug) => [slug, type])));

// Newer articles record their page when published. Older ones are picked by hand
// above, or matched on their title.
export const loanTypeForPost = (post) => loanTypeBySlug(post.loanType || handPicked.get(post.slug)) || loanTypeForText(`${post.title} ${post.slug}`);
