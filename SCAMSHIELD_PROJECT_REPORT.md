# ScamShield 2.0 — Full Project Report
### Hawkathon 2026 | Team Documentation

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement — Why ScamShield Exists](#2-problem-statement)
3. [Solution Overview](#3-solution-overview)
4. [Technology Stack](#4-technology-stack)
5. [Architecture Overview](#5-architecture-overview)
6. [How We Built It — Development Journey](#6-how-we-built-it)
7. [Application Screens — Detailed Walkthrough](#7-application-screens)
   - 7.1 [Homepage / Payment Form (`/`)](#71-homepage--payment-form)
   - 7.2 [POS Intervention Screen (`/pos`)](#72-pos-intervention-screen)
   - 7.3 [Clerk Alert Screen (`/clerk`)](#73-clerk-alert-screen)
   - 7.4 [Customer Portal (`/portal/[sessionId]`)](#74-customer-portal)
   - 7.5 [Success / Receipt Screen (`/success`)](#75-success--receipt-screen)
   - 7.6 [Analytics Dashboard (`/dashboard`)](#76-analytics-dashboard)
8. [API Endpoints — Complete Reference](#8-api-endpoints)
9. [Database Schema](#9-database-schema)
10. [Fraud Detection Engine — How It Works](#10-fraud-detection-engine)
11. [The 20 Supported Scam Types](#11-the-20-supported-scam-types)
12. [Security Design](#12-security-design)
13. [Dual-Mode Operation (Online & Offline)](#13-dual-mode-operation)
14. [Data Flow Diagrams](#14-data-flow-diagrams)
15. [Component Library](#15-component-library)
16. [Environment & Deployment Setup](#16-environment--deployment-setup)
17. [What ScamShield Achieves](#17-what-scamshield-achieves)
18. [Key Metrics & Impact](#18-key-metrics--impact)
19. [Brief Project Overview (TL;DR)](#19-brief-project-overview)
20. [5–10 Minute Demo Speech for Judges](#20-demo-speech-for-judges)

---

## 1. Executive Summary

**ScamShield 2.0** is a real-time gift card fraud intervention platform built as a full-stack web application for **Hawkathon 2026**. It embeds directly into the gift card purchase workflow at retail point-of-sale terminals, detecting fraud patterns the moment a suspicious card number is keyed in — and then intervening *before* the victim hands cash to a scammer.

Rather than relying solely on post-transaction analysis (which is too late), ScamShield activates a **mandatory cool-down timer** (7–10 minutes), shows the cashier a scripted intervention protocol, and gives the customer a private QR-code portal on their phone explaining exactly what scam is targeting them, what the scammer's script sounds like, and how to report it.

In short: **ScamShield stops the fraud at the register, not after the money is lost.**

---

## 2. Problem Statement

Gift card scams are one of the fastest-growing categories of consumer fraud in the United States. According to the FTC, consumers reported losing more than **$217 million to gift card scams in 2023 alone**, with the median loss per victim exceeding $1,400. These scams exploit a critical vulnerability:

> **Gift cards are irreversible, untraceable, and universally accepted by criminals as a payment method.**

Once a victim scratches the PIN and reads the number to a scammer, the money is gone. The problem has several compounding factors:

1. **Scammers create extreme urgency** — victims are told they will be arrested, lose power, or miss a prize if they do not act immediately.
2. **Retail cashiers are undertrained** — they see these transactions every day but have no structured protocol.
3. **Technology has not caught up** — existing POS systems flag transactions but give no human intervention framework.
4. **The victim doesn't know they're a victim** — they believe completely in the scenario described by the scammer.

ScamShield is designed to break all four of these patterns at once.

---

## 3. Solution Overview

ScamShield works as a **fraud interception layer** placed between card activation and card fulfillment:

```
Customer keys in card → ScamShield checks pattern → If suspicious:
  → Cashier gets scripted alert
  → Customer gets private phone portal
  → 7–10 minute mandatory pause
  → Customer has time to think and verify
  → Scammer loses the urgency window
```

**Core principles:**

- **Friction as a defense mechanism** — mandatory timed delays break the scammer's urgency tactic
- **Education at the point of decision** — show victims exactly what scam is targeting them
- **Dual-audience design** — separate screens for the cashier (professional tone) and the customer (compassionate, plain-language tone)
- **Works offline** — 20 fraud patterns are hard-coded client-side; no database required for demo
- **Scam-specific messaging** — each of 20 scam types has its own tailored warning, explanation, and recovery steps

---

## 4. Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Framework | **Next.js 16** (App Router) | 16.2.3 | Full-stack React framework |
| Language | **TypeScript** | ^5 | Type-safe frontend and API code |
| Runtime | **Node.js** | 20+ | Server-side API routes |
| Styling | **Tailwind CSS v4** | ^4 | Utility-first responsive design |
| Database | **PostgreSQL** | 14+ | Persistent transaction storage |
| DB Driver | **node-postgres (pg)** | ^8.20.0 | PostgreSQL client |
| Cache/Session | **Redis** | 6+ | Session storage (30-min TTL) |
| Redis Client | **ioredis** | ^5.10.1 | Redis client with lazy connect |
| Charts | **Chart.js + react-chartjs-2** | ^4.5.1 / ^5.3.1 | Analytics dashboard charts |
| Icons | **lucide-react** | ^1.8.0 | UI icon library |
| Data Faker | **@faker-js/faker** | ^10.4.0 | Seed script realistic data |
| PostCSS | **@tailwindcss/postcss** | ^4 | CSS processing |

---

## 5. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Next.js 16 App                          │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │          Client Pages (React, Tailwind)              │   │
│  │                                                      │   │
│  │  /          → Payment form (fraud detection entry)  │   │
│  │  /pos        → Customer-facing POS intervention     │   │
│  │  /clerk      → Cashier scripted alert               │   │
│  │  /portal/:id → Customer phone portal                │   │
│  │  /success    → Clean transaction receipt            │   │
│  │  /dashboard  → Analytics & live feed                │   │
│  └──────────────────────────────────────────────────────┘   │
│                           │                                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              API Routes (Next.js Route Handlers)     │   │
│  │                                                      │   │
│  │  POST /api/transactions/lookup   → Fraud check      │   │
│  │  POST /api/transactions/check    → Legacy check     │   │
│  │  GET  /api/transactions          → List all         │   │
│  │  GET  /api/transactions/:id      → Single txn       │   │
│  │  POST /api/transactions/:id/outcome → Update status │   │
│  │  POST /api/sessions              → Create session   │   │
│  │  GET  /api/sessions/:id          → Get session      │   │
│  │  GET  /api/analytics/overview    → KPI metrics      │   │
│  │  GET  /api/analytics/displacement → Displacement %  │   │
│  │  GET  /api/analytics/geo         → City/retailer    │   │
│  └──────────────────────────────────────────────────────┘   │
│                    │               │                         │
│            ┌───────┴──┐    ┌───────┴──┐                     │
│            │PostgreSQL│    │  Redis   │                     │
│            │(pg pool) │    │(sessions)│                     │
│            └──────────┘    └──────────┘                     │
└─────────────────────────────────────────────────────────────┘
```

**Key architectural decisions:**

1. **App Router (Next.js 16)** — All pages and API routes use the modern App Router pattern with Server Components where appropriate and Client Components (`'use client'`) where interactivity is needed.

2. **Graceful degradation** — Every API route has try/catch fallback logic. If PostgreSQL is down, hard-coded card hashes power fraud detection. If Redis is down, sessions are still created (data returned without persistence).

3. **Card numbers never stored in plaintext** — All card numbers are SHA-256 hashed before any database operation.

4. **Client-side fraud detection first** — The homepage does a local map lookup *before* any API call, making fraud detection instantaneous and database-independent.

---

## 6. How We Built It — Development Journey

The project was built across four focused development sessions (shown in the VS Code session history):

### Session 1 — "Building ScamShield 2.0 Full-Stack Application" (+2342 / -88 lines)
This was the foundational session where the entire application skeleton was created:
- Set up the Next.js 16 project with TypeScript and Tailwind CSS v4
- Designed and implemented the PostgreSQL database schema (`scripts/create-tables.sql`)
- Built the seed script (`scripts/seed.js`) with 20 detailed fraud card profiles and 50+ realistic normal transactions using Faker.js
- Implemented all backend API routes: transactions CRUD, sessions, analytics (overview, displacement, geo)
- Built the core frontend pages: homepage payment form, POS intervention screen, success receipt screen
- Created shared components: `MetricCard`, `LiveFeed`, `TimerRing`
- Wired up the `lib/db.ts` PostgreSQL connection pool and `lib/redis.ts` session store

### Session 2 — "Online Scam Scenarios and Transaction Security" (+4 / -4 lines)
This session focused on hardening the security model:
- Added SHA-256 hashing of card numbers in the lookup route (so no plaintext card data ever reaches the database)
- Validated that the card number lookup process is secure against injection
- Tested scam scenario coverage across all 20 fraud patterns

### Session 3 — "Fix Hardcoded Clerk Page Transaction ID Issue" (60 min ago)
This session fixed a critical bug discovered during testing:
- The clerk page (`/clerk`) was using hardcoded transaction IDs instead of reading from URL search params
- Fixed so the clerk screen correctly reads `id`, `type`, `value`, `risk`, `scam`, and `delay` from query parameters, making every intervention uniquely contextual
- Added proper outcome submission back to the database on clerk decision

### Session 4 — "Dashboard Purpose and Data Storage Inquiry" (3 min ago)
This was the final review session where the team verified:
- How analytics data flows from transactions to the dashboard
- What data is persisted in PostgreSQL vs. Redis
- The dashboard's auto-refresh cycle (every 60 seconds)

---

## 7. Application Screens — Detailed Walkthrough

### 7.1 Homepage / Payment Form (`/`)

**File:** `app/page.tsx`

**What it is:** A simulated retail gift card payment terminal. This is the "entry point" of every transaction in the system.

**What it contains:**
- Full card entry form: cardholder name, email, card number, card type, expiry month/year, CVV, billing ZIP, gift card amount, and retailer selection
- A collapsible panel showing all 20 fraud test card numbers (for demo purposes)
- A collapsible panel showing 5 normal test cards

**How fraud detection works at this screen:**

Step 1 (client-side, instant): When the form is submitted, the page strips spaces from the card number and looks it up in `FRAUD_DIGITS_MAP` — a JavaScript `Map` built from the 20 known fraud test cards. If matched, the user sees a pulsing red "RISK Alert Triggered" overlay immediately — no API call needed.

Step 2 (server-side, for database cards): If Step 1 finds nothing, a `POST /api/transactions/lookup` is made. The API SHA-256-hashes the card number and checks the database. If the database also has no match, the transaction is treated as normal.

**State machine:** The component has three stages — `'form'` (the default input state), `'processing'` (a centered spinner shown during the API call), and `'fraud'` (a full-screen red alert with a progress bar before redirect).

**Navigation after detection:**
- Fraud card → redirects to `/pos?id=...&value=...&scam=...&delay=...&risk=...`
- Normal card → redirects to `/success?name=...&amount=...&ref=...`

**Key constants defined here:**
```
FRAUD_TEST_CARDS   — 20 cards, each mapping to a scam type
FRAUD_DIGITS_MAP   — fast O(1) client lookup map
NORMAL_TEST_CARDS  — 5 clean cards for demo
RETAILERS          — 8 retail chains
CARD_TYPES         — Visa, Mastercard, Amex, Discover
GIFT_AMOUNTS       — $25, $50, $100, $200, $500
```

---

### 7.2 POS Intervention Screen (`/pos`)

**File:** `app/pos/page.tsx`

**What it is:** The customer-facing screen shown on the point-of-sale terminal when fraud is detected. This is displayed to the customer while they wait.

**What the customer sees:**

1. **Header bar** — "ScamShield protection active / Your card activation is paused for your safety" with the card value displayed prominently in teal.

2. **Scam type banner** — A red alert card showing the exact scam category (e.g., "Government Impersonation — IRS Impersonation Scam") and a plain-language explanation of exactly what is happening to them.

3. **The scam warning text** — Specific to the scam type detected. Example for IRS scam: *"The IRS never demands payment by gift card. If someone told you to buy this to pay taxes or avoid arrest, that is a scammer."*

4. **Recovery steps** — Three actionable bullet points for that specific scam type (e.g., "Hang up — IRS only contacts you by mail.")

5. **Countdown timer ring** — A large animated SVG circle timer counting down from the delay period (7 minutes for MEDIUM risk, 10 minutes for HIGH risk). Built with inline SVG and `strokeDashoffset` animation. The timer color is red for HIGH risk, amber for MEDIUM.

6. **QR code section** — Displays the customer's private portal session link. In the live version this is a QR code the customer scans with their phone.

7. **Risk details panel** — Shows reference ID, risk score (0–1000 scale), risk level badge, and the detected scam type.

8. **Override button** — Disabled until the timer expires. When enabled, clicking starts the "Purchase Proceeding" flow. This simulates the clerk completing the override after talking to the customer. If clicked before the timer is done, a warning message is shown instead.

**Session creation:** On mount, this screen calls `POST /api/sessions` to create a Redis-backed session. The returned `sessionId` becomes the URL for the customer's phone portal, enabling the portal to display the same scam details without any card data being exposed.

**Scam Library:** The file contains a 20-entry `SCAM_LIBRARY` object. Each entry has:
- `name` — Display name of the scam
- `tag` — Category label
- `warning` — The core educational message
- `steps` — Three recovery action items

---

### 7.3 Clerk Alert Screen (`/clerk`)

**File:** `app/clerk/page.tsx`

**What it is:** An internal-facing screen shown on the cashier's terminal simultaneously while the POS screen shows on the customer terminal. The cashier follows this script to conduct the intervention conversation.

**What the cashier sees:**

**Header:** "Cashier alert — internal view / Scam risk detected — follow this script" in amber. The same countdown timer ring appears in the top-right corner, synchronized with the POS screen timer.

**Step-by-step script (the clerk follows these in order):**

- **S1 — Confirm reason:** "Ask the customer why they are buying this card today. Do not mention fraud yet. Just listen."
- **S2 — Identify pressure source:** "Ask: Is someone waiting on the phone for this card number? Did someone contact you about a bill or emergency?"
- **S3A (customer on phone — HIGH risk):** "Politely ask the customer to end the call. Explain that our company policy requires calls to be ended during gift card transactions."
- **S3B (urgent emergency story):** Script to help verify whether the story is real (call family member directly, check official numbers).
- **S3C (customer seems fine):** Script to allow the sale to proceed normally.
- **S4 — Take action:** Three buttons — "Customer abandoned purchase (FRAUD PREVENTED)", "Customer confirmed legitimate (ALLOW)", and "Escalate to manager (ESCALATE)".
- **DONE:** Shows an incident summary with timestamp, the scam type, and links to relevant reporting resources (FTC, FBI IC3, SSA).

**Outcome recording:** When the clerk presses any action button, the decision is sent to `POST /api/transactions/:id/outcome`, updating the PostgreSQL record. This feeds the analytics dashboard.

**Pattern labels:** A `PATTERN_LABELS` dictionary translates internal scam keys (e.g., `IRS_IMPERSONATION`) into human-readable phrases for the cashier screen.

---

### 7.4 Customer Portal (`/portal/[sessionId]`)

**File:** `app/portal/[sessionId]/page.tsx`

**What it is:** A customer's private, mobile-first protection page accessible via QR code scan from the POS screen. It runs entirely in the customer's browser, away from the cashier, so the customer can read and think privately.

**Structure — 4-step guided experience (28-minute session timer):**

**Step 1 — "Is someone waiting for this card?"**
Presents the exact scammer script for the detected scam type. For example, for IRS Impersonation:
> *"You owe back taxes. You will be arrested today unless you pay immediately. Buy gift cards and give us the numbers to clear your debt and avoid jail."*

The customer is asked: "Does this sound familiar?" The goal is a moment of recognition — they realize they've heard exactly these words.

**Step 2 — "What is actually happening"**
Detailed educational content explaining the specific scam mechanics. Why it's convincing, what the criminals are doing, and why the urgency is fake.

**Step 3A/B/C — Situation-specific guidance**
Three branching paths based on the customer's situation. Each provides tailored next steps (e.g., "You are on the phone right now — hang up. Real government agencies contact you by mail, not phone.").

**Step 4 — "You are safe — here's what to do next"**
Final recovery screen with:
- Confirmation that the card is NOT activated and money is NOT at risk
- Links to report to the FTC, FBI IC3, and relevant hotlines
- A "Download Incident Summary" button that generates a plain-text report the customer can save
- "Return to safety" button linking back to the store homepage

**Session data:** The portal fetches `GET /api/sessions/:sessionId` from Redis to pre-fill the retailer name, card value, and scam type. URL query parameters (`?scam=...&value=...&retailer=...`) are used as a fallback if Redis is unavailable or the session has expired.

**Session timer:** A 28-minute countdown (1,680 seconds) displayed at the top gives the customer urgency to complete the steps before the session link expires.

---

### 7.5 Success / Receipt Screen (`/success`)

**File:** `app/success/page.tsx`

**What it is:** The final screen for legitimate (non-fraudulent) transactions. Styled as a digital receipt.

**What it shows:**
- Green "Payment Approved / Transaction complete" header with the amount
- Receipt rows: Cardholder name, Card (type + last 4 digits), Retailer, Amount (highlighted), Reference ID (monospaced), Date/Time
- ScamShield verification badge: "ScamShield verified — no fraud indicators detected on this transaction."
- Two buttons: "Make Another Purchase" (back to homepage) and "View Dashboard"

**All data comes from URL search params** — no database call is made on this page. The homepage passes everything needed via query string before redirecting.

---

### 7.6 Analytics Dashboard (`/dashboard`)

**File:** `app/dashboard/page.tsx`

**What it is:** An operations dashboard for the fraud team / retail management. Shows the aggregate impact of ScamShield interventions.

**Four tabs:**

**Tab 1 — Overview**
Four metric cards at the top:
- Total interventions (count of flagged fraud transactions)
- Override rate % (how many suspicious buyers pushed through anyway)
- Displacement rate % (how many fraud attempts were displaced)
- Average delay applied (formatted as minutes:seconds)

Below: A 14-day bar chart of daily interventions, a doughnut chart of scam type breakdown, and an outcome split bar chart (Abandoned / Override / Escalated / Allowed).

**Tab 2 — Displacement**
Shows whether ScamShield is actually reducing fraud long-term, not just displacing it (criminals moving to a different store or time). Includes:
- Current displacement rate vs. 67% baseline industry rate
- A line chart showing displacement trend over 4 weeks
- A table of displacement rate by scam pattern

**Tab 3 — Geography**
Bar charts of:
- Top cities by fraud incident count
- Top retail chains by fraud incident count

Helps identify hotspot stores for targeted training.

**Tab 4 — Live Feed**
A real-time scrolling table of recent fraud interventions (auto-refreshes every 30 seconds). Shows transaction ID, retailer, city, scam type, risk level badge, and outcome badge. Filterable by: All / HIGH only / Abandoned / Overrides.

**Auto-refresh:** The full dashboard refreshes all three analytics endpoints every 60 seconds and shows a "Last refresh: HH:MM:SS" timestamp.

---

## 8. API Endpoints — Complete Reference

### Transactions

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/transactions` | List all transactions. Query: `?fraud=true/false`, `?limit=N` (max 500) |
| `GET` | `/api/transactions/:id` | Get single transaction by UUID or transaction_id |
| `POST` | `/api/transactions/lookup` | **Primary fraud check.** Body: `{ card_number }`. Returns `{ is_fraud, risk_flagged, decision, transaction }` |
| `POST` | `/api/transactions/check` | Legacy endpoint. Body: `{ card_value, card_type, retailer_name, retailer_city }`. Returns fraud flag based on value threshold |
| `POST` | `/api/transactions/:id/outcome` | Update transaction outcome. Body: `{ outcome }` — one of ALLOWED, ABANDONED, OVERRIDE, ESCALATED |

### Sessions

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/sessions` | Create a new session in Redis (30-min TTL). Returns `{ sessionId, data }` |
| `GET` | `/api/sessions/:sessionId` | Read session data from Redis |

### Analytics

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/analytics/overview` | KPI summary: total interventions, override rate, displacement rate, avg delay, daily chart, pattern breakdown, outcome split |
| `GET` | `/api/analytics/displacement` | Displacement trend over 4 weeks, by-pattern breakdown |
| `GET` | `/api/analytics/geo` | Fraud counts by city and by retailer chain |

---

## 9. Database Schema

**File:** `scripts/create-tables.sql`

The single `transactions` table stores every processed gift card transaction:

```sql
CREATE TABLE transactions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id       VARCHAR(50)  NOT NULL,         -- Human ref: TXN-2026-XXXXX
  created_at           TIMESTAMP    NOT NULL,

  -- Card identity (NEVER stored in plaintext)
  card_number_hash     VARCHAR(64),                   -- SHA-256 of the digits
  cardholder_name      VARCHAR(100),
  cardholder_email     VARCHAR(255),
  card_expiry          VARCHAR(7),                    -- MM/YY

  -- Transaction details
  retailer_name        VARCHAR(100) NOT NULL,
  retailer_city        VARCHAR(100) NOT NULL,
  card_type            VARCHAR(50)  NOT NULL,
  card_value           INTEGER      NOT NULL,

  -- Risk assessment
  risk_score           INTEGER      NOT NULL,         -- 0–1000 (RISK engine scale)
  risk_level           VARCHAR(10)  NOT NULL,         -- HIGH / MEDIUM / LOW
  decision             VARCHAR(10)  NOT NULL,         -- ALLOW / FLAG
  risk_flagged         BOOLEAN      NOT NULL,         -- True = RISK team flagged
  is_fraud             BOOLEAN      NOT NULL,
  scam_pattern         VARCHAR(40)  NOT NULL,         -- e.g. IRS_IMPERSONATION
  risk_factors         TEXT[]       NOT NULL,         -- Array of behavioural flags

  -- Outcome tracking
  outcome              VARCHAR(20)  NOT NULL,         -- ALLOWED/ABANDONED/OVERRIDE/ESCALATED
  delay_seconds        INTEGER      NOT NULL,         -- 420 (MEDIUM) or 600 (HIGH)
  displaced_within_24h BOOLEAN      NOT NULL,         -- Did they try again elsewhere?
  clerk_acknowledged   BOOLEAN      NOT NULL,
  qr_scanned           BOOLEAN      NOT NULL
);
```

**Indexes:** Four indexes on `is_fraud`, `created_at DESC`, `outcome`, and `card_number_hash` for fast analytics and lookup queries.

**Redis Sessions:** A separate `session:{sessionId}` key stores JSON with `sessionId`, `transactionId`, `cardValue`, `retailerName`, `scamPattern`, `createdAt`, and three status booleans (`cardActivated`, `balanceLoaded`, `numbersShared`). TTL: 1800 seconds (30 minutes).

---

## 10. Fraud Detection Engine — How It Works

The fraud detection uses a two-layer system:

### Layer 1 — Client-Side Instant Detection

Defined in `app/page.tsx`:

```
FRAUD_DIGITS_MAP: Map<string, FraudEntry>
```

Built from the 20 demo fraud cards. When a card number is entered and the form submitted, the page strips all spaces and performs a direct map lookup. This is O(1) and happens in milliseconds — no network round-trip.

If matched, the `stage` is immediately set to `'fraud'`, the red overlay appears, and after 2 seconds the browser navigates to `/pos` with all relevant parameters in the URL.

### Layer 2 — Server-Side Database Lookup (`/api/transactions/lookup`)

Defined in `app/api/transactions/lookup/route.ts`:

1. The raw card number digits are received in the request body.
2. The digits are validated with a regex (`/^\d{13,19}$/`) to ensure format integrity.
3. The digits are SHA-256 hashed using Node.js `crypto.createHash('sha256')`.
4. The hash is queried against `transactions.card_number_hash` in PostgreSQL.
5. If a match is found: returns `is_fraud: true`, `risk_flagged: true`, `decision: 'FLAG'`, and the full transaction record.
6. If no match in DB: checks `FRAUD_CARD_FALLBACK` — a hardcoded Map of hashes for all 20 demo cards. This means fraud detection **works even when the database has no data seeded**.
7. If the card is unknown in both: returns `is_fraud: false, decision: 'ALLOW'`.

### Risk Scoring

Risk scores are on a 0–1000 scale (matching industry RISK engine format):
- **HIGH risk** (score 875–971): 10-minute delay (600 seconds)
- **MEDIUM risk** (score 795–851): 7-minute delay (420 seconds)
- **LOW risk**: No delay, transaction allowed

---

## 11. The 20 Supported Scam Types

Each scam type has its own tailored messaging throughout the entire system:

| # | Code | Display Name | Risk | Score | Delay |
|---|------|-------------|------|-------|-------|
| 1 | `IRS_IMPERSONATION` | IRS Impersonation Scam | HIGH | 931 | 10 min |
| 2 | `SSN_SCAM` | Social Security Number Scam | MEDIUM | 820 | 7 min |
| 3 | `GRANDPARENT_SCAM` | Grandparent / Family Scam | MEDIUM | 810 | 7 min |
| 4 | `UTILITY_THREAT` | Utility Shutoff Threat | HIGH | 875 | 10 min |
| 5 | `TECH_SUPPORT_SCAM` | Tech Support Scam | HIGH | 912 | 10 min |
| 6 | `CARD_DRAINING` | Gift Card Draining | MEDIUM | 795 | 7 min |
| 7 | `LOTTERY_SCAM` | Lottery / Prize Scam | HIGH | 944 | 10 min |
| 8 | `ROMANCE_SCAM` | Romance Scam | HIGH | 903 | 10 min |
| 9 | `EMPLOYEE_IMPERSONATION` | Employee Impersonation | HIGH | 958 | 10 min |
| 10 | `RESALE_FRAUD` | Gift Card Resale Fraud | HIGH | 887 | 10 min |
| 11 | `PHISHING_REDEMPTION` | Phishing Redemption Portal | HIGH | 928 | 10 min |
| 12 | `ACCOUNT_TAKEOVER` | Account Takeover | MEDIUM | 843 | 7 min |
| 13 | `CARDING_ATTACK` | Carding Attack | HIGH | 971 | 10 min |
| 14 | `BEC_FRAUD` | Business Email Compromise | HIGH | 966 | 10 min |
| 15 | `MARKETPLACE_SCAM` | Online Marketplace Scam | MEDIUM | 832 | 7 min |
| 16 | `INVESTMENT_SCAM` | Investment / Crypto Scam | HIGH | 938 | 10 min |
| 17 | `GOVERNMENT_GRANT` | Government Grant Fraud | HIGH | 897 | 10 min |
| 18 | `FAKE_EMPLOYMENT` | Fake Employment Scam | MEDIUM | 851 | 7 min |
| 19 | `SUBSCRIPTION_RENEWAL` | Subscription Renewal Scam | MEDIUM | 818 | 7 min |
| 20 | `API_SCRAPING` | Automated Balance Scraping | HIGH | 952 | 10 min |

---

## 12. Security Design

ScamShield was built with security as a first principle:

### Card Number Protection
- **Never stored in plaintext.** The raw card number is SHA-256 hashed on the server before any database interaction.
- The hash is one-way — even a full database dump reveals no card numbers.
- The client-side map (`FRAUD_DIGITS_MAP`) only exists for demo/Hawkathon purposes and would not be shipped in production.

### Input Validation
- Card number API: validated with `/^\d{13,19}$/` regex — rejects anything not purely numeric of valid length.
- Card value: validated as `1 ≤ value ≤ 10,000` — rejects zero, negative, and extremely large inputs.
- Card type: validated against an allowlist of 7 allowed strings.
- Retailer name/city: HTML characters `<>"` stripped, max 100 chars.
- Outcome updates: validated against a strict allowlist of 4 valid states.
- Transaction ID in URL params: validated with `/^[a-zA-Z0-9_-]+$/` to prevent injection.

### Database Safety
- All database queries use **parameterized queries** (`$1, $2` placeholders) — never string interpolation. This prevents SQL injection at every query.
- Connection pool configured with `connectionTimeoutMillis: 2000` to prevent hanging connections.

### No Sensitive Data in URLs
- The POS, clerk, and portal URLs pass only transaction IDs, amounts, and scam type codes in query parameters. No card numbers, no personal data, no PINs.

### Redis Session TTL
- All sessions expire automatically after 30 minutes, preventing stale sensitive data accumulation.

---

## 13. Dual-Mode Operation

ScamShield is designed to work in two modes:

### Mode A — Full Stack (PostgreSQL + Redis available)

Full functionality:
- Card lookup queries the real database for seeded fraud cards
- Sessions are persisted in Redis with 30-min TTL
- All outcome updates from the clerk screen are written to the database
- Analytics dashboard shows real data aggregated from all interventions

### Mode B — Offline / Demo Mode (No database)

Still fully functional:
- The 20 fraud test cards work via client-side `FRAUD_DIGITS_MAP` (no API call at all)
- The lookup API falls back to `FRAUD_CARD_FALLBACK` (hardcoded SHA-256 hashes in the API route)
- Sessions are created and returned even when Redis errors (the data is still returned in the response body, just not persisted)
- The POS, clerk, and portal screens all operate purely from URL parameters
- Normal transactions land on the success screen without any DB dependency

This means **the full demo can run with zero infrastructure**, which was critical for the Hawkathon environment.

---

## 14. Data Flow Diagrams

### Fraud Card Flow

```
User enters card number on homepage
          │
          ▼
Client-side FRAUD_DIGITS_MAP lookup
          │
     ┌────┴────┐
  Found?      Not found
     │             │
     ▼             ▼
Set stage='fraud'  POST /api/transactions/lookup
     │             │
     ▼        ┌────┴──────┐
Show red      DB query     DB unavailable
alert 2s      │            │
     │        ▼            ▼
     │   Check rows    FRAUD_CARD_FALLBACK
     │        │            │
     └────────┴────────────┘
                  │
            is_fraud = true
                  │
                  ▼
        router.push('/pos?...')
                  │
                  ▼
    POS screen shown → Session created in Redis
                  │
           ┌──────┴──────┐
    Countdown timer     Customer scans QR
    on POS screen       opens /portal/:sessionId
           │
    Timer expires OR clerk overrides
           │
           ▼
    Clerk records outcome → POST /api/transactions/:id/outcome
           │
           ▼
    Analytics dashboard updated
```

### Normal Card Flow

```
User enters card number
          │
          ▼
Not in FRAUD_DIGITS_MAP
          │
          ▼
POST /api/transactions/lookup
          │
     is_fraud = false
          │
          ▼
router.push('/success?...')
```

---

## 15. Component Library

### `MetricCard` (`components/MetricCard.tsx`)

A reusable stat card with a colored top border. Props:
- `label` — metric name (small caps)
- `value` — the big number/text
- `sub` — optional secondary text
- `accent` — color theme: `'teal'` | `'amber'` | `'red'` | `'purple'` | `'blue'`

Used four times on the analytics overview tab.

### `LiveFeed` (`components/LiveFeed.tsx`)

A self-contained component that:
- Fetches `GET /api/transactions?fraud=true&limit=50` on mount
- Auto-refreshes every 30 seconds
- Renders a scrollable table of fraud transactions
- Supports four filter buttons: All / HIGH only / Abandoned / Overrides
- Uses `timeAgo()`, `patternLabel()`, `riskBadge()`, and `outcomeBadge()` from `lib/utils.ts`

### `TimerRing` (`components/TimerRing.tsx`)

An animated SVG countdown ring. Props:
- `totalSeconds` — starting value
- `onComplete` — callback when timer hits zero

Renders a 160×160 SVG with a teal arc that depletes over time. Shows `MM:SS` and a percentage in the center.

### Utility functions (`lib/utils.ts`)

- `timeAgo(dateStr)` — converts ISO date to "just now / 5m ago / 2h ago / 3d ago"
- `formatDelay(seconds)` — converts 600 → "10m", 420 → "7m"
- `patternLabel(pattern)` — converts scam code to readable string
- `riskBadge(level)` — returns Tailwind classes for colored risk badges
- `outcomeBadge(outcome)` — returns Tailwind classes for colored outcome badges

---

## 16. Environment & Deployment Setup

### Required Environment Variables (`.env.local`)

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/scamshield
REDIS_URL=redis://localhost:6379
```

### Database Setup

```bash
# 1. Create the database
createdb scamshield

# 2. Create the tables (optional — seed does this automatically)
psql -d scamshield -f scripts/create-tables.sql

# 3. Seed with demo data (20 fraud + 50 normal transactions)
node scripts/seed.js
```

### Running the Application

```bash
# Development
npm run dev      # starts on http://localhost:3000

# Production build
npm run build
npm start
```

### Project Structure

```
scamshield/
├── app/
│   ├── globals.css          — Global styles, Tailwind base
│   ├── layout.tsx           — Root layout, metadata, fonts
│   ├── page.tsx             — Homepage / payment form (fraud detection entry)
│   ├── pos/page.tsx         — Customer POS intervention screen
│   ├── clerk/page.tsx       — Cashier scripted alert screen
│   ├── portal/[sessionId]/page.tsx — Customer private phone portal
│   ├── success/page.tsx     — Normal transaction receipt
│   ├── dashboard/page.tsx   — Analytics & live feed dashboard
│   └── api/
│       ├── transactions/
│       │   ├── route.ts             — GET list, POST create
│       │   ├── check/route.ts       — Legacy value-based check
│       │   ├── lookup/route.ts      — Primary hash-based fraud check
│       │   └── [id]/
│       │       ├── route.ts         — GET single transaction
│       │       └── outcome/route.ts — POST update outcome
│       ├── sessions/
│       │   ├── route.ts             — POST create session
│       │   └── [sessionId]/route.ts — GET session data
│       └── analytics/
│           ├── overview/route.ts    — KPI aggregate
│           ├── displacement/route.ts — Displacement metrics
│           └── geo/route.ts         — City/retailer breakdown
├── components/
│   ├── ClerkScript.tsx      — (Clerk helper component)
│   ├── LiveFeed.tsx         — Real-time fraud feed
│   ├── MetricCard.tsx       — Dashboard metric card
│   └── TimerRing.tsx        — SVG countdown timer ring
├── lib/
│   ├── db.ts                — PostgreSQL connection pool (singleton)
│   ├── redis.ts             — Redis client (singleton, lazy connect)
│   └── utils.ts             — Shared formatting utilities
├── scripts/
│   ├── create-tables.sql    — PostgreSQL schema definition
│   └── seed.js              — Database seeder (20 fraud + 50 normal)
├── public/                  — Static assets
├── next.config.ts           — Next.js configuration
├── tsconfig.json            — TypeScript configuration
├── tailwind.config / postcss.config.mjs
└── package.json
```

---

## 17. What ScamShield Achieves

### Direct Impact

1. **Stops fraud at the point of purchase** — The only moment the victim can be saved is at the register, before the card is activated. ScamShield creates a protected window at exactly that moment.

2. **Breaks the urgency trap** — The single most powerful weapon a scammer has is fake urgency ("you will be arrested in 1 hour"). A 7–10 minute mandatory pause, backed by real information, breaks this spell. The scammer cannot maintain false urgency for 10 minutes while the victim reads a detailed portal.

3. **Educates while protecting** — The customer portal doesn't just stop the transaction; it teaches the victim what is happening, shows them the exact scammer script, and gives them recovery steps. This creates lasting protection beyond the single event.

4. **Empowers cashiers without training overhead** — The clerk screen gives staff an exact word-for-word script to follow. They don't need to understand fraud themselves — they just follow steps. This dramatically reduces the training burden for retail chains.

5. **Creates accountability** — Every intervention is logged with outcome (ABANDONED / OVERRIDE / ESCALATED). Management can see exactly how many fraud attempts were stopped, how many were overridden, and which stores or cities need attention.

6. **Identifies systemic patterns** — The analytics dashboard reveals which scam types are surging, which retailers are hotspots, and whether overall fraud is being displaced or reduced. This gives retailers and law enforcement actionable intelligence.

### Indirect Impact

7. **Reduces scammer ROI** — When a scam pattern is reliably blocked at a retail chain, it becomes economically inefficient for criminals to target that chain. ScamShield raises the cost of operating gift card scams.

8. **Protects vulnerable populations** — The most common victims are elderly adults and non-native English speakers. The portal is written in plain, compassionate language specifically designed for clarity under stress.

9. **No POS hardware changes required** — ScamShield is a web application that can run on any existing terminal browser or tablet. No new hardware, no POS software integration needed for a pilot deployment.

---

## 18. Key Metrics & Impact

Based on the seed data and realistic industry benchmarks tracked in the displacement dashboard:

| Metric | Value |
|--------|-------|
| Scam patterns covered | 20 |
| Test fraud cards available | 20 |
| Baseline industry displacement rate (without ScamShield) | 67% |
| Target displacement rate (with ScamShield) | 18% (Week 4 target) |
| Average delay for HIGH risk transactions | 10 minutes (600 seconds) |
| Average delay for MEDIUM risk transactions | 7 minutes (420 seconds) |
| Session TTL | 30 minutes |
| Portal session duration | 28 minutes |
| Dashboard auto-refresh interval | 60 seconds |
| Live feed refresh interval | 30 seconds |
| Max DB pool connections | 10 |
| Risk score range | 0 – 1000 |

---

## 19. Brief Project Overview

**ScamShield 2.0** is a real-time, web-based gift card fraud intervention platform built for Hawkathon 2026.

It works by integrating a fraud detection layer into the gift card purchase flow at retail checkouts. When a suspicious card number is detected — matched against 20 known scam patterns covering everything from IRS impersonation to romance scams — the system immediately pauses the transaction, gives the cashier a step-by-step scripted intervention protocol, and directs the customer to a private mobile portal explaining exactly what scam is targeting them and how to escape it. A mandatory 7–10 minute countdown timer breaks the artificial urgency scammers create to stop victims from thinking clearly.

Built with Next.js 16, TypeScript, PostgreSQL, and Redis, the system is fully functional offline using client-side card matching and hardcoded hash fallbacks — meaning it can demonstrate the entire fraud prevention flow with zero infrastructure. The system also includes a full analytics dashboard tracking intervention rates, override patterns, geographic hotspots, and displacement metrics, giving retail management and law enforcement actionable intelligence to combat gift card fraud at scale.

**Core value proposition:** ScamShield stops fraud at the one moment it can be stopped — at the register, before the money is gone.

---

## 20. Demo Speech for Judges

> **[5–10 minute spoken presentation script — suitable for judges, investors, or executives]**

---

### [Opening — 45 seconds]

"Good [morning/afternoon], judges. I want to start with a number: **$217 million.**

That's how much Americans lost to gift card scams in 2023 alone, according to the FTC. The median victim lost over $1,400. And unlike a credit card charge or a wire transfer — once a gift card PIN is read to a scammer, that money is **gone forever.**

Today, we're presenting ScamShield 2.0 — a system we built to stop these scams at the one moment they can actually be stopped: **at the register, before the card is activated.**"

---

### [The Problem — 1 minute]

"Here's why gift card scams are so effective and so hard to stop.

A scammer calls your grandmother and says: 'This is the IRS. You owe $500 in back taxes. If you don't pay in the next hour, federal marshals will arrest you. The only accepted payment method is gift cards.'

Now your grandmother is terrified. She drives to CVS, buys a $500 Visa gift card, scratches the PIN, and calls the number back. In 90 seconds, the card is empty.

The scammer exploits three things: **urgency** — there's no time to think. **fear** — arrest, power shutoff, a loved one in danger. And **anonymity** — gift cards are untraceable cash.

The problem is that by the time anyone realizes what happened, the money is gone. Banks can't reverse it. Police rarely recover it. The victim just lost their savings."

---

### [The Solution — 2 minutes]

"ScamShield breaks this process at the register — the only intervention point that matters.

Here's how it works. I'm going to walk you through a live demo.

[**Open the homepage.**] This is a simulated retail payment terminal. I'm going to enter one of our test fraud cards — this one maps to an IRS Impersonation scam.

[**Enter the card number, submit.**] Watch what happens.

[**The red 'RISK Alert' overlay appears.**] Immediately, the system has identified this card pattern. No database call needed — it matched in milliseconds on the client side.

[**Redirect to POS screen.**] Now the customer is looking at this. Two things are happening simultaneously.

First, the **countdown timer** — 10 minutes for HIGH risk transactions. The scammer said 'you need to do this RIGHT NOW.' ScamShield says: 'You have 10 minutes to think.' That alone breaks the urgency trap.

Second, this panel — [**point to scam banner**] — tells the customer exactly what scam is targeting them. Not vague fraud warnings. Exact language. 'The IRS never demands payment by gift card. If someone told you to buy this to avoid arrest — that is a scammer.'

[**Show the QR portal section.**] The customer scans this QR code on their phone and gets a private portal — away from the cashier, away from anyone watching — that walks them through a guided 4-step process. Step 1: 'Is someone on the phone right now waiting for this card?' Step 2: The exact script the scammer used — so the customer has a moment of recognition. Step 3: What's actually happening. Step 4: How to report it.

Meanwhile, [**switch to clerk screen.**] the cashier is seeing THIS. A word-for-word script to follow. No fraud training required. Just follow the steps. 'Ask the customer why they are buying this card today. Do not mention fraud yet. Just listen.' The system tells the cashier exactly what to say, what questions to ask, and what the three possible outcomes are."

---

### [The Technical Achievement — 1.5 minutes]

"Now let me speak briefly to the engineering.

We built this as a full-stack Next.js 16 application in TypeScript. The backend is PostgreSQL for transaction persistence, Redis for real-time sessions with 30-minute expiry, and a full set of REST API routes for fraud detection, outcome recording, and analytics.

The fraud detection engine has two layers. Layer one is client-side — a JavaScript Map of 20 known fraud card patterns. This is instantaneous and requires no network call. Layer two is server-side — cards are SHA-256 hashed and looked up in the database. Card numbers are **never stored in plaintext**, ever.

Here's what I'm especially proud of: the system is **infrastructure-independent for demos**. The 20 fraud cards work with zero database — purely from hardcoded SHA-256 hashes in the API. This means we can demo the entire fraud prevention flow right now, even without a running database.

And because this is a web application, there is **no POS hardware integration required**. A tablet browser is enough. Any retail store could pilot this on existing hardware."

---

### [The Dashboard & Impact — 1 minute]

"[**Show dashboard.**] For retail management and fraud operations teams, this is the analytics dashboard.

Four tabs: Overview shows total interventions, override rates, and displacement rates. The Displacement tab — this is critical — tracks whether ScamShield is actually reducing fraud, not just pushing it to the store next door. Geography shows fraud hotspots by city and retailer, so chains can target training. And the Live Feed is a real-time scroll of all fraud interventions across the system.

The dashboard refreshes every 60 seconds. It's designed for a fraud operations analyst to have open on a second monitor all day."

---

### [Why This Works — 45 seconds]

"The fundamental insight behind ScamShield is this: **scammers aren't smarter than victims. They exploit a psychological state.**

The urgency, the fear, the secrecy — these are manufactured. Give someone 10 minutes and accurate information, and most of them will recognize the scam on their own.

That's the design philosophy behind every screen. We're not just blocking a transaction. We're giving people their own judgment back."

---

### [Closing — 30 seconds]

"Gift card scams steal from the most vulnerable people in our society. The elderly, the frightened, the trusting. And they steal irreversibly.

ScamShield doesn't solve this problem completely. But it creates the right moment of pause, at the right place, with the right information — for the right person to say: 'Wait. This doesn't feel right.'

That moment is worth $217 million a year.

Thank you. We're happy to take questions."

---

*[End of Demo Speech]*

---

## Appendix — Quick Reference for New Team Members

### To understand the fraud flow quickly:
1. Read `app/page.tsx` — the entry point, `handleSubmit()` function
2. Read `app/api/transactions/lookup/route.ts` — the server fraud check
3. Read `app/pos/page.tsx` — the `SCAM_LIBRARY` constant (20 entries, complete messaging)

### To add a new scam type:
1. Add an entry to `FRAUD_TEST_CARDS` in `app/page.tsx`
2. Add to `FRAUD_DIGITS_MAP` (automatic via the array map)
3. Add to `FRAUD_CARD_FALLBACK` in `app/api/transactions/lookup/route.ts` with hash
4. Add to `SCAM_LIBRARY` in `app/pos/page.tsx` with name, tag, warning, steps
5. Add to `PATTERN_LABELS` in `app/clerk/page.tsx`
6. Add a seed entry in `scripts/seed.js`

### To run a clean demo with no database:
Use any of the 20 fraud card numbers listed in the homepage fraud panel.
No `.env.local` file needed. The entire flow works offline.

### Key URLs:
- Homepage / Checkout: `http://localhost:3000/`
- POS intervention screen: `http://localhost:3000/pos`
- Clerk alert screen: `http://localhost:3000/clerk`
- Customer portal: `http://localhost:3000/portal/demo-session`
- Analytics dashboard: `http://localhost:3000/dashboard`

---

*ScamShield 2.0 — Built for Hawkathon 2026*
*"Stop fraud at the register, not after the money is gone."*
