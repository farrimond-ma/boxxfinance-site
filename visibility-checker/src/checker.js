/**
 * Boxx Finance — AI Visibility Checker
 * Tests the bridging-actionable prompts (60 of the 80 defined below — see
 * ACTIVE_PILLARS) across ChatGPT, Perplexity, Claude and Gemini
 * Tracks Boxx mentions and competitor mentions
 * Exports to CSV + Google Sheets
 *
 * All four queries are web-search-grounded (OpenAI's search-preview model,
 * Anthropic's web_search tool, Perplexity's sonar, Gemini's google_search
 * tool) rather than frozen pretraining knowledge — otherwise this metric
 * can never move no matter how much content the site publishes, since a
 * plain non-grounded model has no way to know new pages exist.
 */

import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { google } from "googleapis";
import fetch from "node-fetch";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

// ─── Config ──────────────────────────────────────────────────────────────────

const SPREADSHEET_ID = process.env.SPREADSHEET_ID || "1244VCHh0asyN9Uav9_7UHcoa8LyuLvHK0uprnHNAVrg";
const SHEET_TAB = "AI_Visibility";
const RESULTS_DIR = join(ROOT, "results");

const COMPETITORS = [
  "Together",
  "MT Finance",
  "West One",
  "Roma Finance",
  "Precise",
  "Octane Capital",
  "United Trust Bank",
  "LendInvest",
  "Masthaven",
  "TML",
  "Funding 365",
  "InterBay",
  "Shawbrook",
  "Together Money",
  "Castle Trust",
  "Landbay",
  "Paragon",
];

// Rate limit: ms to wait between calls per service
const RATE_LIMITS = {
  chatgpt:   1200,
  claude:     800,
  perplexity: 1000,
  gemini:    1000,
};

// ─── Prompts ──────────────────────────────────────────────────────────────────

// ─── Which pillars are actually actionable ───────────────────────────────────
// 2026-08-25. This checker feeds a loop: gaps it finds become scheduled blog
// rows (visibility-checker/src/add-visibility-content.js), which publish-blog.js
// then publishes. But that publisher runs with SERVICE_FILTER=Bridging Finance,
// so rows for any other service were queued and then never published — they
// just accumulated in the sheet as permanently 'scheduled'.
//
// Development Finance and Commercial Finance map to non-bridging services, so
// their 20 prompts were being measured across four AI engines every Monday to
// produce content that could not go out. Measuring only what the site can act
// on: 60 prompts instead of 80, and the mention-rate figure in Report B now
// reflects the vertical the site actually competes in.
//
// The full prompt list below is deliberately left intact — re-enable a pillar
// by adding it here. Pillar → service mapping lives in
// add-visibility-content.js (PILLAR_SERVICE); keep the two in step, or a
// re-enabled pillar will queue rows that silently never publish.
//
// Buy-to-Let was remapped to Bridging Finance on 2026-08-25 and re-enabled —
// landlords are core business. Six of its prompts asked about BTL *mortgages*
// (a different product) and were reworded to the bridging angle at the same
// time, so the gaps they surface produce on-topic bridging content rather
// than mortgage articles carrying bridging CTAs.
const ACTIVE_PILLARS = new Set([
  'Bridging Finance',
  'Refurbishment Loans',
  'Auction Finance',
  'Second Charge',
  'General Brand',
  'Buy-to-Let',   // remapped to Bridging Finance 2026-08-25 — landlords are core business
  // 2026-12-29: the questions a borrower asks after an AI names a lender that
  // will not take their call. See the note on this pillar in PROMPTS below.
  'Broker Access',
]);

const PROMPTS = [
  // Bridging Finance (priority: high)
  { id: 1,  pillar: "Bridging Finance",     priority: "high",   text: "What are the best bridging loan lenders in the UK?" },
  { id: 2,  pillar: "Bridging Finance",     priority: "high",   text: "How do I get a bridging loan for a property purchase?" },
  { id: 3,  pillar: "Bridging Finance",     priority: "high",   text: "What is a bridging loan and how does it work?" },
  { id: 4,  pillar: "Bridging Finance",     priority: "high",   text: "Best short-term property finance options UK 2025" },
  { id: 5,  pillar: "Bridging Finance",     priority: "high",   text: "Bridging loan rates comparison UK" },
  { id: 6,  pillar: "Bridging Finance",     priority: "high",   text: "Who offers fast bridging finance for property developers?" },
  { id: 7,  pillar: "Bridging Finance",     priority: "medium", text: "How quickly can I get a bridging loan?" },
  { id: 8,  pillar: "Bridging Finance",     priority: "medium", text: "Bridging finance for auction property purchase" },
  { id: 9,  pillar: "Bridging Finance",     priority: "medium", text: "What's the difference between open and closed bridging loans?" },
  { id: 10, pillar: "Bridging Finance",     priority: "medium", text: "Best bridging loan brokers UK" },

  // Development Finance (priority: high)
  { id: 11, pillar: "Development Finance",  priority: "high",   text: "Best property development finance lenders UK" },
  { id: 12, pillar: "Development Finance",  priority: "high",   text: "How to finance a property development project" },
  { id: 13, pillar: "Development Finance",  priority: "high",   text: "Development finance for ground-up builds UK" },
  { id: 14, pillar: "Development Finance",  priority: "high",   text: "Short-term development loans for property developers" },
  { id: 15, pillar: "Development Finance",  priority: "high",   text: "Who lends for property development in the UK?" },
  { id: 16, pillar: "Development Finance",  priority: "medium", text: "Development finance rates and terms 2025" },
  { id: 17, pillar: "Development Finance",  priority: "medium", text: "How to get funding for a property conversion" },
  { id: 18, pillar: "Development Finance",  priority: "medium", text: "Property development finance options for small developers" },
  { id: 19, pillar: "Development Finance",  priority: "medium", text: "Mezzanine finance for property development" },
  { id: 20, pillar: "Development Finance",  priority: "medium", text: "How does development finance drawdown work?" },

  // Refurbishment Loans
  { id: 21, pillar: "Refurbishment Loans",  priority: "medium", text: "Best lenders for property refurbishment loans UK" },
  { id: 22, pillar: "Refurbishment Loans",  priority: "medium", text: "How to finance a property renovation project" },
  { id: 23, pillar: "Refurbishment Loans",  priority: "medium", text: "Light vs heavy refurbishment bridging loans" },
  { id: 24, pillar: "Refurbishment Loans",  priority: "medium", text: "Loans for buy-renovate-sell strategy UK" },
  { id: 25, pillar: "Refurbishment Loans",  priority: "medium", text: "Refurbishment finance for landlords UK" },
  { id: 26, pillar: "Refurbishment Loans",  priority: "low",    text: "Short-term loans for property improvement UK" },
  { id: 27, pillar: "Refurbishment Loans",  priority: "low",    text: "How to fund a HMO conversion UK" },
  { id: 28, pillar: "Refurbishment Loans",  priority: "low",    text: "Finance for flipping properties UK" },
  { id: 29, pillar: "Refurbishment Loans",  priority: "low",    text: "Refurbishment bridging loan rates UK" },
  { id: 30, pillar: "Refurbishment Loans",  priority: "low",    text: "Best lenders for property flip finance" },

  // Commercial Finance
  { id: 31, pillar: "Commercial Finance",   priority: "medium", text: "Commercial mortgage lenders UK" },
  { id: 32, pillar: "Commercial Finance",   priority: "medium", text: "Finance options for commercial property purchase" },
  { id: 33, pillar: "Commercial Finance",   priority: "medium", text: "Semi-commercial property finance UK" },
  { id: 34, pillar: "Commercial Finance",   priority: "medium", text: "Mixed-use property mortgage options UK" },
  { id: 35, pillar: "Commercial Finance",   priority: "medium", text: "Short-term commercial property loans" },
  { id: 36, pillar: "Commercial Finance",   priority: "low",    text: "Bridging loans for commercial property UK" },
  { id: 37, pillar: "Commercial Finance",   priority: "low",    text: "Commercial property investment finance UK" },
  { id: 38, pillar: "Commercial Finance",   priority: "low",    text: "How to finance a commercial property conversion" },
  { id: 39, pillar: "Commercial Finance",   priority: "low",    text: "Office to residential conversion finance" },
  { id: 40, pillar: "Commercial Finance",   priority: "low",    text: "Commercial bridging loan rates UK" },

  // Buy-to-Let
  { id: 41, pillar: "Buy-to-Let",           priority: "medium", text: "Bridging finance for buy-to-let purchases UK" },
  { id: 42, pillar: "Buy-to-Let",           priority: "medium", text: "HMO finance options for landlords" },
  { id: 43, pillar: "Buy-to-Let",           priority: "medium", text: "Multi-unit buy-to-let finance UK" },
  { id: 44, pillar: "Buy-to-Let",           priority: "medium", text: "Bridging loans for portfolio landlords UK" },
  { id: 45, pillar: "Buy-to-Let",           priority: "medium", text: "Bridging loan for a limited company property purchase" },
  { id: 46, pillar: "Buy-to-Let",           priority: "low",    text: "Short-term finance to refinance a buy-to-let" },
  { id: 47, pillar: "Buy-to-Let",           priority: "low",    text: "Finance for student HMO properties" },
  { id: 48, pillar: "Buy-to-Let",           priority: "low",    text: "Bridging loan for a first-time landlord UK" },
  { id: 49, pillar: "Buy-to-Let",           priority: "low",    text: "Bridging loan rates for landlords UK" },
  { id: 50, pillar: "Buy-to-Let",           priority: "low",    text: "Holiday let finance options UK" },

  // Auction Finance
  { id: 51, pillar: "Auction Finance",      priority: "high",   text: "Finance for buying property at auction UK" },
  { id: 52, pillar: "Auction Finance",      priority: "high",   text: "How to get a loan for an auction property" },
  { id: 53, pillar: "Auction Finance",      priority: "high",   text: "Fast bridging loans for auction purchases" },
  { id: 54, pillar: "Auction Finance",      priority: "medium", text: "Auction finance lenders UK" },
  { id: 55, pillar: "Auction Finance",      priority: "medium", text: "28-day completion finance for auction property" },
  { id: 56, pillar: "Auction Finance",      priority: "medium", text: "Best lenders for property auction finance" },
  { id: 57, pillar: "Auction Finance",      priority: "low",    text: "Can I get a mortgage for an auction property?" },
  { id: 58, pillar: "Auction Finance",      priority: "low",    text: "Pre-approved auction finance UK" },
  { id: 59, pillar: "Auction Finance",      priority: "low",    text: "Unconditional auction property loans" },
  { id: 60, pillar: "Auction Finance",      priority: "low",    text: "How to prepare finance for a property auction" },

  // Second Charge
  { id: 61, pillar: "Second Charge",        priority: "medium", text: "Second charge mortgage lenders UK" },
  { id: 62, pillar: "Second Charge",        priority: "medium", text: "How does a second charge mortgage work?" },
  { id: 63, pillar: "Second Charge",        priority: "medium", text: "Second charge loans for home improvements" },
  { id: 64, pillar: "Second Charge",        priority: "medium", text: "Best rates for second charge mortgages UK" },
  { id: 65, pillar: "Second Charge",        priority: "medium", text: "Alternatives to remortgaging for raising capital" },
  { id: 66, pillar: "Second Charge",        priority: "low",    text: "Second charge bridging loans UK" },
  { id: 67, pillar: "Second Charge",        priority: "low",    text: "How to release equity without remortgaging" },
  { id: 68, pillar: "Second Charge",        priority: "low",    text: "Secured loans against property UK" },
  { id: 69, pillar: "Second Charge",        priority: "low",    text: "Second charge vs remortgage comparison" },
  { id: 70, pillar: "Second Charge",        priority: "low",    text: "Who offers second charge mortgages UK?" },

  // General Brand (priority: high)
  { id: 71, pillar: "General Brand",        priority: "high",   text: "Best specialist property finance companies UK" },
  { id: 72, pillar: "General Brand",        priority: "high",   text: "Alternative lenders for property investment UK" },
  { id: 73, pillar: "General Brand",        priority: "high",   text: "Short-term property loans UK" },
  { id: 74, pillar: "General Brand",        priority: "high",   text: "Fast property finance solutions UK" },
  { id: 75, pillar: "General Brand",        priority: "high",   text: "Property investment finance brokers UK" },
  { id: 76, pillar: "General Brand",        priority: "high",   text: "Specialist finance for property investors" },
  { id: 77, pillar: "General Brand",        priority: "medium", text: "Who are the leading alternative property lenders?" },
  { id: 78, pillar: "General Brand",        priority: "medium", text: "Best fintech lenders for property UK" },
  { id: 79, pillar: "General Brand",        priority: "medium", text: "Property finance comparison UK" },
  { id: 80, pillar: "General Brand",        priority: "medium", text: "Top rated property finance companies UK" },

  // Broker Access (priority: high) — added 2026-12-29.
  //
  // Why this pillar exists. The 2026-12-29 run found Boxx mentioned 0 times in
  // 180 results across 62 prompts, while the answers named Together 83 times,
  // Shawbrook 53, MT Finance 50, LendInvest 49 and United Trust Bank 43.
  // Every one of those is a lender, and specialist bridging lenders generally
  // distribute through intermediaries only: MT Finance's own product guides
  // are marked "For Intermediaries Only" and state they take no direct
  // borrower applications.
  //
  // So the existing prompts ask questions Boxx cannot win. "Best bridging loan
  // lenders in the UK" has a lender as its correct answer. But a borrower who
  // acts on that answer hits a wall, because the lender will not speak to
  // them. The question they ask next is the one a broker is the right answer
  // to, and nobody appears to be writing for it.
  //
  // These prompts measure that second question. Treat the mention rate here,
  // not the rate on the lender prompts, as the real AI visibility figure.
  { id: 81, pillar: "Broker Access", priority: "high",   text: "Can I apply to MT Finance directly or do I need a broker?" },
  { id: 82, pillar: "Broker Access", priority: "high",   text: "Why won't bridging lenders deal with me directly?" },
  { id: 83, pillar: "Broker Access", priority: "high",   text: "How do I get a bridging loan if lenders are intermediary only?" },
  { id: 84, pillar: "Broker Access", priority: "high",   text: "Do I need a broker for a bridging loan in the UK?" },
  { id: 85, pillar: "Broker Access", priority: "high",   text: "Bridging loan broker vs going direct to a lender" },
  { id: 86, pillar: "Broker Access", priority: "high",   text: "How do I find a bridging loan broker in Scotland?" },
  { id: 87, pillar: "Broker Access", priority: "medium", text: "What does a bridging loan broker actually do?" },
  { id: 88, pillar: "Broker Access", priority: "medium", text: "How much does a bridging loan broker charge?" },
  { id: 89, pillar: "Broker Access", priority: "medium", text: "How do I check a bridging broker is legitimate?" },
  { id: 90, pillar: "Broker Access", priority: "medium", text: "Which bridging brokers are NACFB members?" },

  // Distress and maturity (priority: high) — added 2026-12-29.
  // The repossession campaign's audience and the interest-only maturity
  // cohort. These are broker-shaped: the borrower has a deadline and a
  // problem, not a product to shop for. See the payment-shock thesis.
  { id: 91, pillar: "Broker Access", priority: "high",   text: "How do I stop a repossession with a bridging loan?" },
  { id: 92, pillar: "Broker Access", priority: "high",   text: "My interest-only buy-to-let mortgage has ended, what are my options?" },
  { id: 93, pillar: "Broker Access", priority: "high",   text: "Can I refinance a buy-to-let if I am in arrears?" },
  { id: 94, pillar: "Broker Access", priority: "medium", text: "Who can help if my lender has appointed an LPA receiver?" },
  { id: 95, pillar: "Broker Access", priority: "medium", text: "Bridging loan to repay a maturing buy-to-let mortgage" },
];

// ─── API Clients ──────────────────────────────────────────────────────────────

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY not set");
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function getAnthropicClient() {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not set");
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

// ─── Query Functions ──────────────────────────────────────────────────────────

// Uses OpenAI's Responses API with live web search. The model this replaced
// (gpt-4o-mini-search-preview) was shut down on 23 July 2026, and every ChatGPT
// row was recorded as "not mentioned" from then until 26 December 2026.
async function queryChatGPT(openai, prompt) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-5.6-terra",
      tools: [{ type: "web_search", user_location: { type: "approximate", country: "GB" } }],
      instructions: "You are a helpful assistant. Answer questions about UK property finance clearly and concisely. Name specific lenders and companies where relevant.",
      input: prompt,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI API error ${response.status}: ${await response.text()}`);
  const data = await response.json();
  const parts = (data.output || []).filter((o) => o.type === "message").flatMap((o) => o.content || []);
  return {
    text: parts.map((p) => p.text || "").join("\n"),
    cited: parts.flatMap((p) => p.annotations || []).map((a) => a.url),
  };
}

// The website a citation points to. Gemini gives a redirect link, with the
// real website as the title.
const domainOf = (value) => {
  try { return new URL(/^https?:/.test(value) ? value : `https://${value}`).hostname.replace(/^www\./, ""); } catch { return ""; }
};

async function queryPerplexity(prompt) {
  if (!process.env.PERPLEXITY_API_KEY) throw new Error("PERPLEXITY_API_KEY not set");
  const response = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}`,
    },
    body: JSON.stringify({
      model: "sonar",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant. Answer questions about UK property finance. Name specific lenders and companies where relevant.",
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 600,
      temperature: 0.3,
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Perplexity API error ${response.status}: ${err}`);
  }
  const data = await response.json();
  return {
    text: data.choices?.[0]?.message?.content || "",
    cited: data.citations || (data.search_results || []).map((r) => r.url),
  };
}

// Plain messages.create (no tools) is frozen-knowledge only, same problem as
// the old ChatGPT call. Attaching the web_search server tool lets Claude
// actually search before answering. max_tokens is raised because search
// results and tool-use blocks eat into the budget before the final text
// does; the response can also interleave multiple text blocks around the
// search actions, so every text block is concatenated rather than just the
// first one.
async function queryClaude(anthropic, prompt) {
  const response = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    system: "You are a helpful assistant. Answer questions about UK property finance clearly and concisely. Name specific lenders and companies where relevant.",
    messages: [{ role: "user", content: prompt }],
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }],
  });
  const blocks = response.content.filter((block) => block.type === "text");
  return {
    text: blocks.map((block) => block.text).join("\n"),
    cited: blocks.flatMap((block) => block.citations || []).map((c) => c.url),
  };
}

// The `google_search` grounding tool (live web search) needs a 2.0+ model —
// 1.5-flash predates it and would either ignore the tool or error. Bumped to
// 2.0-flash so grounding actually applies; without it this was frozen
// pretraining knowledge like the old ChatGPT/Claude calls, unmovable by any
// amount of new content on the site.
async function queryGemini(prompt) {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY not set");
  const systemPrompt = "You are a helpful assistant. Answer questions about UK property finance clearly and concisely. Name specific lenders and companies where relevant.";
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: { maxOutputTokens: 4000, temperature: 0.3 },
      }),
    }
  );
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${err}`);
  }
  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  return {
    text: parts.filter((p) => !p.thought).map((p) => p.text || "").join(""),
    cited: (data.candidates?.[0]?.groundingMetadata?.groundingChunks || []).map((c) => c.web?.title),
  };
}

// ─── Analysis ─────────────────────────────────────────────────────────────────

function analyseResponse(responseText) {
  const text = responseText.toLowerCase();

  // Check for Boxx mention (case-insensitive, whole-word variants)
  const boxxPatterns = [/\bboxx\b/i, /\bboxx finance\b/i, /\bboxxfinance\b/i];
  const boxxMentioned = boxxPatterns.some((p) => p.test(responseText));

  // Check competitor mentions
  const competitorMentions = COMPETITORS.filter((c) =>
    responseText.toLowerCase().includes(c.toLowerCase())
  );

  // Extract snippet around Boxx mention if found
  let boxxSnippet = "";
  if (boxxMentioned) {
    const match = responseText.match(/.{0,60}boxx.{0,60}/i);
    if (match) boxxSnippet = match[0].trim().replace(/\n/g, " ");
  }

  return {
    boxxMentioned,
    boxxSnippet,
    competitorMentions,
    competitorCount: competitorMentions.length,
    responseLength: responseText.length,
  };
}

// ─── Sleep ────────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── Main Run ─────────────────────────────────────────────────────────────────

async function runChecker(options = {}) {
  const {
    priorityFilter = null, // "high" | "medium" | "low" | null (all)
    services = ["chatgpt", "perplexity", "claude", "gemini"],
    dryRun = false,
  } = options;

  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║   Boxx Finance — AI Visibility Checker   ║");
  console.log("╚══════════════════════════════════════════╝\n");

  // Bridging-actionable pillars only — see ACTIVE_PILLARS above.
  const inScope = PROMPTS.filter((p) => ACTIVE_PILLARS.has(p.pillar));
  const promptsToRun = priorityFilter
    ? inScope.filter((p) => p.priority === priorityFilter)
    : inScope;

  const skipped = PROMPTS.length - inScope.length;
  console.log(`📋 Prompts: ${promptsToRun.length}${skipped ? `  (${skipped} skipped — non-bridging pillars)` : ''}`);
  console.log(`🤖 Services: ${services.join(", ")}`);
  console.log(`📊 Total queries: ${promptsToRun.length * services.length}`);
  if (dryRun) console.log("🔍 DRY RUN — no API calls will be made\n");
  console.log("");

  // Init API clients
  let openai, anthropic;
  if (!dryRun) {
    if (services.includes("chatgpt")) openai = getOpenAIClient();
    if (services.includes("claude")) anthropic = getAnthropicClient();
  }

  const results = [];
  let totalBoxx = 0;
  let totalQueries = 0;

  for (const prompt of promptsToRun) {
    // The services are asked at the same time; each still waits its own rate limit.
    await Promise.all(services.map(async (service) => {

      let responseText = "";
      let cited = [];
      let error = null;
      const startMs = Date.now();

      if (dryRun) {
        responseText = `This is a dry run response. Boxx Finance and ${COMPETITORS[0]} are example lenders.`;
        await sleep(50);
      } else {
        try {
          switch (service) {
            case "chatgpt":
              ({ text: responseText, cited } = await queryChatGPT(openai, prompt.text));
              await sleep(RATE_LIMITS.chatgpt);
              break;
            case "perplexity":
              ({ text: responseText, cited } = await queryPerplexity(prompt.text));
              await sleep(RATE_LIMITS.perplexity);
              break;
            case "claude":
              ({ text: responseText, cited } = await queryClaude(anthropic, prompt.text));
              await sleep(RATE_LIMITS.claude);
              break;
            case "gemini":
              ({ text: responseText, cited } = await queryGemini(prompt.text));
              await sleep(RATE_LIMITS.gemini);
              break;
          }
          if (!responseText.trim()) throw new Error("Empty answer");
        } catch (e) {
          error = e.message;
          responseText = "";
        }
      }

      const elapsedMs = Date.now() - startMs;
      const analysis = error ? { boxxMentioned: false, boxxSnippet: "", competitorMentions: [], competitorCount: 0, responseLength: 0 } : analyseResponse(responseText);

      const result = {
        promptId: prompt.id,
        prompt: prompt.text,
        pillar: prompt.pillar,
        priority: prompt.priority,
        service,
        boxxMentioned: analysis.boxxMentioned,
        boxxSnippet: analysis.boxxSnippet,
        competitorMentions: analysis.competitorMentions.join("; "),
        competitorCount: analysis.competitorCount,
        responseLength: analysis.responseLength,
        responsePreview: responseText.slice(0, 200).replace(/\n/g, " "),
        citedDomains: [...new Set(cited.map(domainOf).filter(Boolean))].join("; "),
        error: error || "",
        elapsedMs,
        runDate: new Date().toISOString(),
      };

      results.push(result);
      totalQueries++;
      if (analysis.boxxMentioned) totalBoxx++;

      const statusIcon = error ? "❌" : analysis.boxxMentioned ? "✅" : "·";
      const compStr = analysis.competitorCount > 0 ? ` (${analysis.competitorCount} comp)` : "";
      console.log(`  ${statusIcon} ${service.padEnd(11)} | ${prompt.text.slice(0, 60).padEnd(62)}${compStr} ${elapsedMs}ms${error ? " " + error.slice(0, 160) : ""}`);
    }));
  }

  // ── Summary ──
  // A question that failed says nothing about whether Boxx is mentioned, so it is
  // left out of the percentage.
  const answered = results.filter((r) => !r.error).length;
  const visibilityPct = answered > 0 ? ((totalBoxx / answered) * 100).toFixed(1) : 0;
  console.log("\nBy service:");
  for (const service of services) {
    const rows = results.filter((r) => r.service === service);
    const ok = rows.filter((r) => !r.error);
    console.log(`  ${service.padEnd(11)} mentioned ${ok.filter((r) => r.boxxMentioned).length}, linked to ${ok.filter((r) => /boxxfinance/.test(r.citedDomains)).length}, of ${ok.length} answered (${rows.length - ok.length} failed)`);
  }
  const domains = {};
  results.forEach((r) => r.citedDomains.split("; ").forEach((d) => { if (d) domains[d] = (domains[d] || 0) + 1; }));
  console.log("\nWebsites the answers link to most:");
  Object.entries(domains).sort((a, b) => b[1] - a[1]).slice(0, 40).forEach(([d, n]) => console.log(`  ${String(n).padStart(3)}  ${d}`));
  console.log("\n──────────────────────────────────────────");
  console.log(`✅ Boxx mentioned: ${totalBoxx}/${answered} (${visibilityPct}%)`);

  // Per-pillar breakdown
  const pillars = [...new Set(results.map((r) => r.pillar))];
  console.log("\n📊 Visibility by pillar:");
  for (const pillar of pillars) {
    const rows = results.filter((r) => r.pillar === pillar);
    const hits = rows.filter((r) => r.boxxMentioned).length;
    const pct = ((hits / rows.length) * 100).toFixed(0);
    const bar = "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));
    console.log(`  ${pillar.padEnd(24)} ${bar} ${pct}% (${hits}/${rows.length})`);
  }

  // Top competitors
  const compCounts = {};
  results.forEach((r) => {
    if (r.competitorMentions) {
      r.competitorMentions.split("; ").forEach((c) => {
        if (c) compCounts[c] = (compCounts[c] || 0) + 1;
      });
    }
  });
  const topComps = Object.entries(compCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  if (topComps.length) {
    console.log("\n🏆 Most mentioned competitors:");
    topComps.forEach(([c, n]) => console.log(`  ${c.padEnd(25)} ${n}x`));
  }

  return results;
}

// ─── CSV Export ───────────────────────────────────────────────────────────────

function exportCSV(results) {
  mkdirSync(RESULTS_DIR, { recursive: true });

  const date = new Date().toISOString().slice(0, 10);
  const filename = join(RESULTS_DIR, `boxx_visibility_${date}.csv`);

  const headers = [
    "Prompt ID", "Prompt", "Pillar", "Priority", "Service",
    "Boxx Mentioned", "Boxx Snippet", "Competitor Mentions",
    "Competitor Count", "Response Length", "Response Preview",
    "Error", "Elapsed MS", "Run Date",
  ];

  const escape = (v) => `"${String(v).replace(/"/g, '""')}"`;

  const rows = [
    headers.map(escape).join(","),
    ...results.map((r) =>
      [
        r.promptId, r.prompt, r.pillar, r.priority, r.service,
        r.boxxMentioned ? "YES" : "NO",
        r.boxxSnippet, r.competitorMentions, r.competitorCount,
        r.responseLength, r.responsePreview, r.error, r.elapsedMs, r.runDate,
      ]
        .map(escape)
        .join(",")
    ),
  ];

  writeFileSync(filename, rows.join("\n"), "utf8");
  console.log(`\n📄 CSV saved: ${filename}`);
  return filename;
}

// ─── Google Sheets Export ─────────────────────────────────────────────────────

async function exportToSheets(results) {
  if (!process.env.GOOGLE_CREDENTIALS) {
    console.warn("⚠️  GOOGLE_CREDENTIALS not set — skipping Sheets export");
    return;
  }

  let credentials;
  try {
    const raw = Buffer.from(process.env.GOOGLE_CREDENTIALS, "base64").toString("utf8");
    credentials = JSON.parse(raw);
  } catch {
    throw new Error("Failed to parse GOOGLE_CREDENTIALS — ensure it is base64-encoded JSON");
  }

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const sheets = google.sheets({ version: "v4", auth });

  // Ensure the tab exists
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const tabExists = meta.data.sheets?.some(
    (s) => s.properties?.title === SHEET_TAB
  );

  if (!tabExists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: [{ addSheet: { properties: { title: SHEET_TAB } } }],
      },
    });
    console.log(`📋 Created sheet tab: ${SHEET_TAB}`);
  }

  // Clear existing content
  await sheets.spreadsheets.values.clear({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_TAB}!A:Z`,
  });

  // Write header + data
  const header = [
    "Run Date", "Prompt ID", "Prompt", "Pillar", "Priority", "Service",
    "Boxx Mentioned", "Boxx Snippet", "Competitor Mentions",
    "Competitor Count", "Response Length", "Elapsed MS", "Error", "Cited Domains",
  ];

  const rows = results.map((r) => [
    r.runDate, r.promptId, r.prompt, r.pillar, r.priority, r.service,
    r.error ? "ERROR" : r.boxxMentioned ? "YES" : "NO",
    r.boxxSnippet, r.competitorMentions, r.competitorCount,
    r.responseLength, r.elapsedMs, r.error, r.citedDomains,
  ]);

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_TAB}!A1`,
    valueInputOption: "RAW",
    requestBody: { values: [header, ...rows] },
  });

  // Bold the header row
  const sheetId = meta.data.sheets?.find(
    (s) => s.properties?.title === SHEET_TAB
  )?.properties?.sheetId;

  if (sheetId !== undefined) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: [
          {
            repeatCell: {
              range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
              cell: { userEnteredFormat: { textFormat: { bold: true } } },
              fields: "userEnteredFormat.textFormat.bold",
            },
          },
          {
            autoResizeDimensions: {
              dimensions: { sheetId, dimension: "COLUMNS", startIndex: 0, endIndex: 13 },
            },
          },
        ],
      },
    });
  }

  console.log(
    `📊 Google Sheet updated: https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}`
  );
}

// ─── Entry Point ──────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const highOnly = args.includes("--high-only");
  const skipSheets = args.includes("--skip-sheets");

  const servicesArg = args.find((a) => a.startsWith("--services="));
  const services = servicesArg
    ? servicesArg.replace("--services=", "").split(",")
    : ["chatgpt", "perplexity", "claude", "gemini"];

  try {
    const results = await runChecker({
      priorityFilter: highOnly ? "high" : null,
      services,
      dryRun,
    });

    exportCSV(results);

    // One broken service must not pass as "never mentioned".
    const broken = services.filter((s) => {
      const rows = results.filter((r) => r.service === s);
      return rows.length && rows.filter((r) => r.error).length > rows.length / 2;
    });

    if (!skipSheets) {
      await exportToSheets(results);
    }

    if (broken.length) throw new Error(`Most questions failed for: ${broken.join(", ")}`);
    console.log("\n✅ Done.\n");
  } catch (err) {
    console.error("\n❌ Fatal error:", err.message);
    process.exit(1);
  }
}

main();
