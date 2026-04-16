'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, CreditCard, Loader2, AlertTriangle, ChevronDown, ChevronUp, Lock, CheckCircle } from 'lucide-react';
import Link from 'next/link';

const FRAUD_TEST_CARDS = [
  { number: '4111 1111 1111 0001', scam: 'IRS Impersonation',         scam_key: 'IRS_IMPERSONATION',      risk: 'HIGH',   risk_score: 931, delay: 600 },
  { number: '4111 1111 1111 0002', scam: 'Social Security Scam',      scam_key: 'SSN_SCAM',               risk: 'MEDIUM', risk_score: 820, delay: 420 },
  { number: '4111 1111 1111 0003', scam: 'Grandparent Scam',          scam_key: 'GRANDPARENT_SCAM',       risk: 'MEDIUM', risk_score: 810, delay: 420 },
  { number: '4111 1111 1111 0004', scam: 'Utility Shutoff Threat',    scam_key: 'UTILITY_THREAT',         risk: 'HIGH',   risk_score: 875, delay: 600 },
  { number: '4111 1111 1111 0005', scam: 'Tech Support Scam',         scam_key: 'TECH_SUPPORT_SCAM',      risk: 'HIGH',   risk_score: 912, delay: 600 },
  { number: '4111 1111 1111 0006', scam: 'Card Draining',             scam_key: 'CARD_DRAINING',          risk: 'MEDIUM', risk_score: 795, delay: 420 },
  { number: '4111 1111 1111 0007', scam: 'Lottery / Prize Scam',      scam_key: 'LOTTERY_SCAM',           risk: 'HIGH',   risk_score: 944, delay: 600 },
  { number: '4111 1111 1111 0008', scam: 'Romance Scam',              scam_key: 'ROMANCE_SCAM',           risk: 'HIGH',   risk_score: 903, delay: 600 },
  { number: '4111 1111 1111 0009', scam: 'Employee Impersonation',    scam_key: 'EMPLOYEE_IMPERSONATION', risk: 'HIGH',   risk_score: 958, delay: 600 },
  { number: '4111 1111 1111 0010', scam: 'Gift Card Resale Fraud',    scam_key: 'RESALE_FRAUD',           risk: 'HIGH',   risk_score: 887, delay: 600 },
  { number: '5500 0000 0000 0001', scam: 'Phishing Portal',           scam_key: 'PHISHING_REDEMPTION',    risk: 'HIGH',   risk_score: 928, delay: 600 },
  { number: '5500 0000 0000 0002', scam: 'Account Takeover',          scam_key: 'ACCOUNT_TAKEOVER',       risk: 'MEDIUM', risk_score: 843, delay: 420 },
  { number: '5500 0000 0000 0003', scam: 'Carding Attack',            scam_key: 'CARDING_ATTACK',         risk: 'HIGH',   risk_score: 971, delay: 600 },
  { number: '5500 0000 0000 0004', scam: 'Business Email Compromise', scam_key: 'BEC_FRAUD',              risk: 'HIGH',   risk_score: 966, delay: 600 },
  { number: '5500 0000 0000 0005', scam: 'Marketplace Scam',          scam_key: 'MARKETPLACE_SCAM',       risk: 'MEDIUM', risk_score: 832, delay: 420 },
  { number: '5500 0000 0000 0006', scam: 'Investment Scam',           scam_key: 'INVESTMENT_SCAM',        risk: 'HIGH',   risk_score: 938, delay: 600 },
  { number: '5500 0000 0000 0007', scam: 'Government Grant Fraud',    scam_key: 'GOVERNMENT_GRANT',       risk: 'HIGH',   risk_score: 897, delay: 600 },
  { number: '5500 0000 0000 0008', scam: 'Fake Employment',           scam_key: 'FAKE_EMPLOYMENT',        risk: 'MEDIUM', risk_score: 851, delay: 420 },
  { number: '5500 0000 0000 0009', scam: 'Subscription Renewal',      scam_key: 'SUBSCRIPTION_RENEWAL',   risk: 'MEDIUM', risk_score: 818, delay: 420 },
  { number: '5500 0000 0000 0010', scam: 'API Balance Scraping',      scam_key: 'API_SCRAPING',           risk: 'HIGH',   risk_score: 952, delay: 600 },
];

const FRAUD_DIGITS_MAP = new Map(
  FRAUD_TEST_CARDS.map((c) => [c.number.replace(/\s/g, ''), c])
);

const NORMAL_TEST_CARDS = [
  '4000 0000 0000 0001',
  '4000 0000 0000 0002',
  '4000 0000 0000 0010',
  '4000 0000 0000 0025',
  '4000 0000 0000 0050',
];

const CARD_TYPES   = ['Visa','Mastercard','American Express','Discover'];
const RETAILERS    = ['CVS Pharmacy','Walgreens','Walmart','Target','Kroger','Dollar General','Best Buy','7-Eleven'];
const MONTHS       = ['01','02','03','04','05','06','07','08','09','10','11','12'];
const YEARS        = ['26','27','28','29','30'];
const GIFT_AMOUNTS = ['$25','$50','$100','$200','$500'];

function formatCardInput(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})(?=.)/g, '$1 ');
}

type Stage = 'form' | 'processing' | 'fraud';

export default function HomePage() {
  const router = useRouter();

  const [name,       setName]       = useState('');
  const [email,      setEmail]      = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardType,   setCardType]   = useState(CARD_TYPES[0]);
  const [expMonth,   setExpMonth]   = useState('');
  const [expYear,    setExpYear]    = useState('');
  const [cvv,        setCvv]        = useState('');
  const [billingZip, setBillingZip] = useState('');
  const [amount,     setAmount]     = useState('');
  const [retailer,   setRetailer]   = useState(RETAILERS[0]);

  const [stage,           setStage]           = useState<Stage>('form');
  const [formError,       setFormError]        = useState('');
  const [showFraudPanel,  setShowFraudPanel]   = useState(true);
  const [showNormalPanel, setShowNormalPanel]  = useState(false);

  function fillCard(number: string) {
    setCardNumber(number);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    const digits = cardNumber.replace(/\s/g, '');
    if (digits.length < 13)              { setFormError('Card number must be at least 13 digits.'); return; }
    if (!expMonth || !expYear)           { setFormError('Select an expiry month and year.'); return; }
    if (cvv.length < 3)                  { setFormError('CVV must be 3–4 digits.'); return; }
    if (!billingZip.match(/^\d{5}$/))    { setFormError('Enter a valid 5-digit billing ZIP.'); return; }

    setStage('processing');

    const last4 = digits.slice(-4);
    const refId = `TXN-2026-${Math.floor(Math.random() * 99999).toString().padStart(5, '0')}`;

    const fraudEntry = FRAUD_DIGITS_MAP.get(digits);
    if (fraudEntry) {
      const cardVal = parseFloat(amount) || 500;
      // Auto-save to DB
      fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transaction_id: refId, card_value: cardVal, card_type: `${cardType} Gift Card`,
          retailer_name: retailer, retailer_city: 'Unknown',
          is_fraud: true, scam_pattern: fraudEntry.scam_key,
          risk_level: fraudEntry.risk, risk_score: fraudEntry.risk_score,
          delay_seconds: fraudEntry.delay, outcome: 'ABANDONED',
        }),
      }).catch(() => {});
      setStage('fraud');
      setTimeout(() => {
        const params = new URLSearchParams({
          id: `mock-${fraudEntry.scam_key.toLowerCase()}`,
          value: String(cardVal), type: `${cardType} Gift Card`,
          delay: String(fraudEntry.delay), risk: fraudEntry.risk,
          retailer, scam: fraudEntry.scam_key,
          risk_score: String(fraudEntry.risk_score), decision: 'FLAG', ref: refId,
        });
        router.push(`/pos?${params.toString()}`);
      }, 2000);
      return;
    }

    try {
      const res = await fetch('/api/transactions/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card_number: digits }),
      });
      const data = await res.json() as {
        is_fraud: boolean; risk_flagged: boolean; scam_pattern?: string;
        transaction?: { id: string; transaction_id: string; card_value: number; card_type: string; risk_level: string; delay_seconds: number; retailer_name: string; scam_pattern: string; } | null;
      };
      const txn = data.transaction;
      const displayAmount   = amount || String(txn?.card_value ?? 50);
      const displayRetailer = txn?.retailer_name ?? retailer;
      const displayType     = txn?.card_type ?? `${cardType} Gift Card`;
      const displayRef      = txn?.transaction_id ?? refId;

      if (data.is_fraud && data.risk_flagged && txn) {
        // Auto-save fraud transaction to DB
        fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transaction_id: displayRef, card_value: txn.card_value, card_type: txn.card_type,
            retailer_name: txn.retailer_name, retailer_city: 'Unknown',
            is_fraud: true, scam_pattern: txn.scam_pattern,
            risk_level: txn.risk_level, delay_seconds: txn.delay_seconds, outcome: 'ABANDONED',
          }),
        }).catch(() => {});
        setStage('fraud');
        setTimeout(() => {
          const params = new URLSearchParams({
            id: txn.id, value: String(txn.card_value), type: txn.card_type,
            delay: String(txn.delay_seconds || 600), risk: txn.risk_level || 'HIGH',
            retailer: txn.retailer_name, scam: txn.scam_pattern, decision: 'FLAG', ref: displayRef,
          });
          router.push(`/pos?${params.toString()}`);
        }, 2000);
      } else {
        // Auto-save normal (non-fraud) transaction to DB
        fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transaction_id: refId, card_value: parseFloat(displayAmount) || 50,
            card_type: displayType, retailer_name: displayRetailer, retailer_city: 'Unknown',
            is_fraud: false, scam_pattern: 'NORMAL', risk_level: 'LOW', outcome: 'ALLOWED',
          }),
        }).catch(() => {});
        router.push(`/success?${new URLSearchParams({ name: name||'Cardholder', amount: displayAmount, type: displayType, ref: displayRef, retailer: displayRetailer, last4, decision: 'ALLOW' }).toString()}`);
      }
    } catch {
      // Offline fallback — save as normal
      fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transaction_id: refId, card_value: parseFloat(amount) || 50,
          card_type: `${cardType} Gift Card`, retailer_name: retailer, retailer_city: 'Unknown',
          is_fraud: false, scam_pattern: 'NORMAL', risk_level: 'LOW', outcome: 'ALLOWED',
        }),
      }).catch(() => {});
      router.push(`/success?${new URLSearchParams({ name: name||'Cardholder', amount: amount||'50', type: `${cardType} Gift Card`, ref: refId, retailer, last4, decision: 'ALLOW' }).toString()}`);
    }
  }

  // ── Processing overlay ────────────────────────────────────────────────────
  if (stage === 'processing') {
    return (
      <div className="min-h-screen bg-[#1e3a5f] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="bg-white/10 rounded-2xl p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-14 h-14 text-blue-200 animate-spin" />
            <p className="text-white text-lg font-semibold">Processing payment…</p>
            <p className="text-blue-200 text-sm">Verifying card with RISK systems</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Fraud detected overlay ────────────────────────────────────────────────
  if (stage === 'fraud') {
    return (
      <div className="min-h-screen bg-[#1e3a5f] flex items-center justify-center">
        <div className="bg-white rounded-2xl p-10 max-w-sm w-full text-center shadow-2xl mx-4 border-t-4 border-red-500">
          <div className="bg-red-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-5">
            <AlertTriangle className="w-10 h-10 text-red-500 animate-pulse" />
          </div>
          <p className="text-[#1e3a5f] font-bold text-xl mb-2">RISK Alert Triggered</p>
          <p className="text-[#1e3a5f]/60 text-sm">Redirecting to ScamShield intervention…</p>
          <div className="mt-5 h-1.5 bg-red-100 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 rounded-full" style={{ animation: 'grow 2s linear forwards', transformOrigin: 'left' }} />
          </div>
        </div>
        <style>{`@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
      </div>
    );
  }

  // ── Main form ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-white text-[#1e3a5f]">

      {/* Nav */}
      <nav className="bg-[#1e3a5f] px-5 py-3 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="bg-white/15 rounded-lg p-1.5">
            <Shield className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-white text-lg">ScamShield 2.0</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link href="/pos"       className="hidden sm:block text-blue-200 hover:text-white transition-colors px-2 py-1">POS</Link>
          <Link href="/clerk"     className="hidden sm:block text-blue-200 hover:text-white transition-colors px-2 py-1">Clerk</Link>
          <Link href="/portal/demo-session" className="hidden sm:block text-blue-200 hover:text-white transition-colors px-2 py-1">Portal</Link>
          <Link href="/dashboard" className="bg-white text-[#1e3a5f] hover:bg-blue-50 px-4 py-2 rounded-lg font-semibold transition-colors">
            Dashboard →
          </Link>
        </div>
      </nav>

      {/* Hero banner */}
      <div className="bg-gradient-to-br from-[#1e3a5f] to-[#2d5a8e] text-white py-10 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-white/20 rounded-full p-2">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <span className="text-blue-200 text-sm font-medium uppercase tracking-wide">Secure Activation · Protected by ScamShield</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black mb-2">Gift Card Activation Portal</h1>
          <p className="text-blue-200 text-base max-w-lg">
            Enter your card details below to activate. Our RISK system monitors every transaction in real time to keep you safe.
          </p>
          <div className="flex flex-wrap gap-4 mt-4 text-sm text-blue-100">
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-green-300" /> Real-time fraud detection</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-green-300" /> 20 scam pattern library</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-green-300" /> Victim intervention portal</span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col lg:flex-row gap-6">

        {/* ── LEFT: Card form ──────────────────────────────────────────────── */}
        <div className="flex-1 max-w-lg">
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-50 rounded-xl p-2.5">
                <CreditCard className="text-[#1e3a5f] w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#1e3a5f]">Card Details</h2>
                <p className="text-[#1e3a5f]/50 text-sm">All fields are required unless marked optional</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Row: Name + Email */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Full name" required>
                  <input type="text" placeholder="Jane Smith" value={name}
                    onChange={(e) => setName(e.target.value)} className={INPUT} required />
                </Field>
                <Field label="Email address" required>
                  <input type="email" placeholder="jane@example.com" value={email}
                    onChange={(e) => setEmail(e.target.value)} className={INPUT} required />
                </Field>
              </div>

              {/* Card number */}
              <Field label="Card number" required hint="13–16 digits">
                <input type="text" inputMode="numeric" placeholder="0000 0000 0000 0000"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                  maxLength={19} className={`${INPUT} font-mono tracking-widest`} required />
              </Field>

              {/* Row: Expiry + CVV + Card type */}
              <div className="grid grid-cols-3 gap-3">
                <Field label="Exp. month" required>
                  <select value={expMonth} onChange={(e) => setExpMonth(e.target.value)} className={SELECT} required>
                    <option value="">MM</option>
                    {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </Field>
                <Field label="Exp. year" required>
                  <select value={expYear} onChange={(e) => setExpYear(e.target.value)} className={SELECT} required>
                    <option value="">YY</option>
                    {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </Field>
                <Field label="CVV" required>
                  <input type="password" inputMode="numeric" placeholder="•••" maxLength={4}
                    value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g,'').slice(0,4))}
                    className={INPUT} required />
                </Field>
              </div>

              {/* Row: Card type + Billing ZIP */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Card network">
                  <select value={cardType} onChange={(e) => setCardType(e.target.value)} className={SELECT}>
                    {CARD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </Field>
                <Field label="Billing ZIP" required>
                  <input type="text" inputMode="numeric" placeholder="10001" maxLength={5}
                    value={billingZip} onChange={(e) => setBillingZip(e.target.value.replace(/\D/g,'').slice(0,5))}
                    className={INPUT} required />
                </Field>
              </div>

              {/* Row: Retailer + Gift amount */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Purchasing at">
                  <select value={retailer} onChange={(e) => setRetailer(e.target.value)} className={SELECT}>
                    {RETAILERS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </Field>
                <Field label="Card value (USD)">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1e3a5f]/40 text-sm">$</span>
                    <input type="number" min="5" max="2000" step="1" placeholder="50"
                      value={amount} onChange={(e) => setAmount(e.target.value)}
                      className={`${INPUT} pl-7`} />
                  </div>
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {GIFT_AMOUNTS.map((a) => (
                      <button key={a} type="button" onClick={() => setAmount(a.replace('$',''))}
                        className={`px-2 py-0.5 rounded text-xs border transition-colors ${
                          amount === a.replace('$','')
                            ? 'border-[#1e3a5f] text-[#1e3a5f] bg-blue-50 font-semibold'
                            : 'border-blue-200 text-[#1e3a5f]/50 hover:border-[#1e3a5f] hover:text-[#1e3a5f]'
                        }`}>{a}</button>
                    ))}
                  </div>
                </Field>
              </div>

              {formError && (
                <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <button type="submit"
                className="w-full bg-[#1e3a5f] hover:bg-[#162d4a] text-white font-bold py-4 rounded-xl text-base transition-all hover:scale-[1.01] active:scale-[0.99] shadow-lg shadow-blue-200/60"
              >
                Activate Gift Card →
              </button>

              <div className="flex items-center gap-2 text-[#1e3a5f]/40 text-xs justify-center">
                <Shield className="w-3.5 h-3.5" />
                <span>Protected by ScamShield 2.0 · RISK monitoring active</span>
              </div>
            </form>
          </div>
        </div>

        {/* ── RIGHT: Test card panels ───────────────────────────────────────── */}
        <div className="w-full lg:w-80 flex-shrink-0 space-y-3">

          {/* Fraud cards panel */}
          <div className="bg-white border border-red-200 rounded-2xl overflow-hidden shadow-sm">
            <button type="button" onClick={() => setShowFraudPanel(!showFraudPanel)}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-red-50 transition-colors">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span className="text-red-700 font-semibold text-sm">20 Fraud Test Cards</span>
                <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full font-medium">RISK Flagged</span>
              </div>
              {showFraudPanel ? <ChevronUp className="w-4 h-4 text-red-400" /> : <ChevronDown className="w-4 h-4 text-red-400" />}
            </button>
            {showFraudPanel && (
              <div className="px-3 pb-3 space-y-1 max-h-96 overflow-y-auto">
                {FRAUD_TEST_CARDS.map(({ number, scam, risk }) => (
                  <button key={number} type="button" onClick={() => fillCard(number)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100 border border-red-100 hover:border-red-200 transition-all text-left group"
                  >
                    <div>
                      <p className="font-mono text-xs text-[#1e3a5f] group-hover:text-[#1e3a5f] transition-colors">{number}</p>
                      <p className="text-red-600 text-xs mt-0.5">{scam}</p>
                    </div>
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded ml-2 flex-shrink-0 ${
                      risk === 'HIGH' ? 'bg-red-200 text-red-700' : 'bg-amber-100 text-amber-700'
                    }`}>{risk}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Normal cards panel */}
          <div className="bg-white border border-green-200 rounded-2xl overflow-hidden shadow-sm">
            <button type="button" onClick={() => setShowNormalPanel(!showNormalPanel)}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-green-50 transition-colors">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-green-600" />
                <span className="text-green-700 font-semibold text-sm">Normal Test Cards</span>
                <span className="bg-green-100 text-green-600 text-xs px-2 py-0.5 rounded-full font-medium">80 cards</span>
              </div>
              {showNormalPanel ? <ChevronUp className="w-4 h-4 text-green-500" /> : <ChevronDown className="w-4 h-4 text-green-500" />}
            </button>
            {showNormalPanel && (
              <div className="px-3 pb-3 space-y-1">
                <p className="text-[#1e3a5f]/40 text-xs px-1 pb-1">Cards 4000 0000 0000 0001 → 0080 are all normal. 5 samples:</p>
                {NORMAL_TEST_CARDS.map((number) => (
                  <button key={number} type="button" onClick={() => fillCard(number)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-green-50 hover:bg-green-100 border border-green-100 hover:border-green-200 transition-all text-left group"
                  >
                    <p className="font-mono text-xs text-[#1e3a5f] group-hover:text-green-700 transition-colors">{number}</p>
                    <span className="text-green-600 text-xs font-bold">✓ Normal</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="bg-white border border-blue-100 rounded-2xl px-4 py-4 shadow-sm">
            <p className="text-[#1e3a5f] font-semibold text-sm mb-2">How it works</p>
            <div className="space-y-2 text-xs text-[#1e3a5f]/60">
              <p>① Enter any card from the panels above</p>
              <p>② Fill remaining fields (any values)</p>
              <p>③ <span className="text-red-600 font-medium">Red cards</span> → ScamShield intervention at <span className="font-mono text-[#1e3a5f]">/pos</span></p>
              <p>④ <span className="text-green-600 font-medium">Green cards</span> → Payment success at <span className="font-mono text-[#1e3a5f]">/success</span></p>
              <p>⑤ Unknown card → treated as approved</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const INPUT  = 'w-full bg-white border border-blue-200 text-[#1e3a5f] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#1e3a5f] focus:ring-1 focus:ring-[#1e3a5f] placeholder-[#1e3a5f]/30';
const SELECT = 'w-full bg-white border border-blue-200 text-[#1e3a5f] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#1e3a5f] focus:ring-1 focus:ring-[#1e3a5f]';

function Field({ label, required = false, hint, children }: Readonly<{
  label: string; required?: boolean; hint?: string; children: React.ReactNode;
}>) {
  return (
    <div>
      <label className="block text-[#1e3a5f]/60 text-xs mb-1 font-medium">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        {hint && <span className="text-[#1e3a5f]/30 ml-1.5">({hint})</span>}
      </label>
      {children}
    </div>
  );
}
