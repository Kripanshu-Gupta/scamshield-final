'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, CreditCard, CheckCircle, AlertTriangle, Loader2, ChevronRight } from 'lucide-react';

const CARD_TYPES = [
  'Visa Gift Card',
  'Mastercard Gift Card',
  'Vanilla Visa',
  'Amazon Gift Card',
  'Google Play Card',
  'Apple Gift Card',
];

const RETAILER_NAMES = ['CVS Pharmacy', 'Walgreens', 'Walmart', 'Target', 'Dollar General', '7-Eleven'];
const RETAILER_CITIES = ['Chicago, IL', 'Houston, TX', 'Phoenix, AZ', 'Philadelphia, PA', 'San Antonio, TX'];

type Stage = 'form' | 'processing' | 'fraud' | 'approved';

interface TxnResult {
  id: string;
  transaction_id: string;
  card_value: number;
  card_type: string;
  risk_level: string;
  delay_seconds: number;
  retailer_name: string;
  retailer_city: string;
  scam_pattern?: string;
  risk_score?: number;
}

export default function PayPage() {
  const router = useRouter();

  const [stage,       setStage]       = useState<Stage>('form');
  const [amount,      setAmount]      = useState('');
  const [cardType,    setCardType]    = useState(CARD_TYPES[0]);
  const [retailer,    setRetailer]    = useState(RETAILER_NAMES[0]);
  const [cardNumber,  setCardNumber]  = useState('');
  const [txnResult,   setTxnResult]   = useState<TxnResult | null>(null);
  const [formError,   setFormError]   = useState('');

  const randomCity = () => RETAILER_CITIES[Math.floor(Math.random() * RETAILER_CITIES.length)];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    const numVal = parseFloat(amount);
    if (isNaN(numVal) || numVal <= 0 || numVal > 10_000) {
      setFormError('Enter a valid amount between $1 and $10,000.');
      return;
    }

    setStage('processing');
    const city = randomCity();

    try {
      // Step 1: Card number lookup — if a specific card is entered, resolve its scam pattern first
      let lookupPattern: string | null = null;
      let lookupRiskLevel: string | null = null;
      let lookupRiskScore: number | null = null;
      let lookupDelay: number | null = null;
      if (cardNumber.trim()) {
        try {
          const lr = await fetch('/api/transactions/lookup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ card_number: cardNumber.trim() }),
          });
          if (lr.ok) {
            const ld = await lr.json() as {
              is_fraud: boolean; scam_pattern?: string;
              transaction?: { risk_level?: string; risk_score?: number; delay_seconds?: number };
            };
            if (ld.is_fraud) {
              lookupPattern   = ld.scam_pattern ?? null;
              lookupRiskLevel = ld.transaction?.risk_level ?? null;
              lookupRiskScore = ld.transaction?.risk_score ?? null;
              lookupDelay     = ld.transaction?.delay_seconds ?? null;
            }
          }
        } catch { /* lookup failed — continue */ }
      }

      // Step 2: Original fraud detection via /api/transactions/check
      const res = await fetch('/api/transactions/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          card_value:    numVal,
          card_type:     cardType,
          retailer_name: retailer,
          retailer_city: city,
        }),
      });

      if (!res.ok) throw new Error('API error');
      const data = await res.json() as { is_fraud: boolean; transaction: TxnResult };

      // Merge: card lookup overrides scam pattern / risk details if it matched a known card
      const t = data.transaction;
      const finalScam  = lookupPattern    ?? t.scam_pattern  ?? '';
      const finalRisk  = lookupRiskLevel  ?? t.risk_level    ?? 'HIGH';
      const finalScore = lookupRiskScore  ?? t.risk_score    ?? 0;
      const finalDelay = lookupDelay      ?? t.delay_seconds ?? 360;
      const isFraud    = data.is_fraud || lookupPattern !== null;

      // Step 3: Auto-save to DB (fire-and-forget — don't block redirect)
      let savedId  = t.id;
      let savedRef = t.transaction_id;
      try {
        const sr = await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            card_value:    numVal,
            card_type:     cardType,
            retailer_name: retailer,
            retailer_city: city,
            is_fraud:      isFraud,
            scam_pattern:  finalScam  || 'NORMAL',
            risk_level:    finalRisk,
            risk_score:    finalScore,
            delay_seconds: finalDelay,
            outcome:       isFraud ? 'ABANDONED' : 'ALLOWED',
          }),
        });
        if (sr.ok) {
          const sj = await sr.json() as { data?: { id?: string; transaction_id?: string } };
          // Use real DB UUID for clerk outcome tracking
          savedId  = sj.data?.id  ?? savedId;
          savedRef = sj.data?.transaction_id ?? savedRef;
        }
      } catch { /* DB offline — use check API's mock ID */ }

      const txn: TxnResult = {
        id:             savedId,
        transaction_id: savedRef,
        card_value:     numVal,
        card_type:      cardType,
        risk_level:     finalRisk,
        delay_seconds:  finalDelay,
        retailer_name:  retailer,
        retailer_city:  city,
        scam_pattern:   finalScam,
        risk_score:     finalScore,
      };
      setTxnResult(txn);

      if (isFraud) {
        setStage('fraud');
        setTimeout(() => {
          const params = new URLSearchParams({
            id:         txn.id,
            value:      String(numVal),
            type:       cardType,
            delay:      String(finalDelay || 360),
            risk:       finalRisk || 'HIGH',
            retailer,
            scam:       finalScam ?? '',
            risk_score: String(finalScore ?? 0),
            ref:        txn.transaction_id,
          });
          router.push(`/pos?${params.toString()}`);
        }, 2200);
      } else {
        setStage('approved');
      }
    } catch {
      // Offline / API failure: determine fraud locally and fall back to demo data
      const isFraud = numVal >= 200;
      const mockTxn: TxnResult = {
        id:             isFraud ? 'mock-fraud-001' : 'mock-normal-001',
        transaction_id: `TXN-${Date.now()}`,
        card_value:     numVal,
        card_type:      cardType,
        risk_level:     numVal >= 500 ? 'HIGH' : isFraud ? 'MEDIUM' : 'LOW',
        delay_seconds:  numVal >= 500 ? 360 : isFraud ? 300 : 0,
        retailer_name:  retailer,
        retailer_city:  city,
        scam_pattern:   'IRS_IMPERSONATION',
        risk_score:     numVal >= 500 ? 920 : 750,
      };
      setTxnResult(mockTxn);
      if (isFraud) {
        setStage('fraud');
        setTimeout(() => {
          const params = new URLSearchParams({
            id:         mockTxn.id,
            value:      String(mockTxn.card_value),
            type:       mockTxn.card_type,
            delay:      String(mockTxn.delay_seconds),
            risk:       mockTxn.risk_level,
            retailer:   mockTxn.retailer_name,
            scam:       'IRS_IMPERSONATION',
            risk_score: String(mockTxn.risk_score),
          });
          router.push(`/pos?${params.toString()}`);
        }, 2200);
      } else {
        setStage('approved');
      }
    }
  }

  function resetForm() {
    setStage('form');
    setAmount('');
    setCardNumber('');
    setTxnResult(null);
    setFormError('');
  }

  // ── Processing ──────────────────────────────────────────────────────────────
  if (stage === 'processing') {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-5 text-center">
          <Loader2 className="w-16 h-16 text-teal-400 animate-spin" />
          <p className="text-white text-xl font-semibold">Processing transaction…</p>
          <p className="text-slate-400 text-sm">Checking fraud signals</p>
        </div>
      </div>
    );
  }

  // ── Fraud detected ──────────────────────────────────────────────────────────
  if (stage === 'fraud') {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6">
        <div className="bg-red-950 border border-red-700 rounded-2xl p-10 max-w-md w-full text-center shadow-2xl">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-2xl font-bold text-white mb-2">Fraud Pattern Detected</h2>
          <p className="text-red-300 text-sm mb-1">
            ${txnResult?.card_value.toFixed(2)} · {txnResult?.card_type}
          </p>
          <p className="text-slate-400 text-sm mt-3">Redirecting to ScamShield intervention screen…</p>
          <div className="mt-5 h-1 bg-red-900 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 animate-[grow_2.2s_linear_forwards] rounded-full" style={{ width: '100%', transformOrigin: 'left', animation: 'grow 2.2s linear forwards' }} />
          </div>
        </div>
        <style>{`@keyframes grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
      </div>
    );
  }

  // ── Approved ────────────────────────────────────────────────────────────────
  if (stage === 'approved') {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6">
        <div className="bg-[#0d2d1a] border border-green-700 rounded-2xl p-10 max-w-md w-full text-center shadow-2xl">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Transaction Approved</h2>
          <p className="text-green-300 text-sm mb-5">
            ${txnResult?.card_value.toFixed(2)} · {txnResult?.card_type}
          </p>
          <div className="bg-[#0a2010] rounded-xl p-4 text-left text-sm space-y-1.5 mb-6">
            <Row label="Retailer"  value={txnResult?.retailer_name ?? ''} />
            <Row label="Amount"    value={`$${txnResult?.card_value.toFixed(2)}`} />
            <Row label="Card type" value={txnResult?.card_type ?? ''} />
            <Row label="Ref ID"    value={txnResult?.transaction_id ?? ''} mono />
          </div>
          <div className="flex flex-col gap-3">
            <button onClick={resetForm} className="w-full py-3 bg-teal-700 hover:bg-teal-600 text-white rounded-xl font-medium transition-colors">
              New Transaction
            </button>
            <a href="/dashboard" className="w-full py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition-colors block text-center">
              View Dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ── Form ────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-teal-900/60 border border-teal-700 rounded-xl p-2.5">
            <CreditCard className="text-teal-400 w-6 h-6" />
          </div>
          <div>
            <h1 className="text-white text-xl font-bold">Payment Terminal</h1>
            <p className="text-slate-400 text-sm">Gift card activation · POS v2</p>
          </div>
          <Shield className="text-teal-600 w-5 h-5 ml-auto" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Card type */}
          <div>
            <label className="block text-slate-300 text-sm mb-1.5 font-medium">Card type</label>
            <select
              value={cardType}
              onChange={(e) => setCardType(e.target.value)}
              className="w-full bg-[#1e293b] border border-slate-600 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            >
              {CARD_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Retailer */}
          <div>
            <label className="block text-slate-300 text-sm mb-1.5 font-medium">Retailer</label>
            <select
              value={retailer}
              onChange={(e) => setRetailer(e.target.value)}
              className="w-full bg-[#1e293b] border border-slate-600 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            >
              {RETAILER_NAMES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Card number (optional) */}
          <div>
            <label className="block text-slate-300 text-sm mb-1.5 font-medium">
              Card Number <span className="text-slate-500 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="e.g. 4111 1111 1111 0001"
              maxLength={23}
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value.replace(/[^\d\s\-]/g, ''))}
              className="w-full bg-[#1e293b] border border-slate-600 text-white rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 placeholder:text-slate-600"
            />
            <p className="text-slate-500 text-xs mt-1.5">
              Demo fraud cards: <span className="text-amber-400 font-mono">4111 1111 1111 0001</span> (IRS) ·{' '}
              <span className="text-amber-400 font-mono">5500 0000 0000 0001</span> (Phishing) · Any other number = normal
            </p>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-slate-300 text-sm mb-1.5 font-medium">Amount (USD)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">$</span>
              <input
                type="number"
                min="1"
                max="10000"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-[#1e293b] border border-slate-600 text-white rounded-xl pl-8 pr-4 py-3 text-sm font-mono focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                required
              />
            </div>
            {/* Quick-fill presets */}
            <div className="flex gap-2 mt-2">
              {[
                { label: '$25', val: '25',  hint: '✓ Normal' },
                { label: '$50', val: '50',  hint: '✓ Normal' },
                { label: '$200', val: '200', hint: '⚠ Fraud' },
                { label: '$500', val: '500', hint: '⚠ Fraud' },
              ].map(({ label, val, hint }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    hint.startsWith('⚠')
                      ? 'border-red-800 text-red-400 hover:bg-red-900/40'
                      : 'border-slate-600 text-slate-400 hover:bg-slate-700/50'
                  } ${amount === val ? 'bg-slate-700 border-teal-600 text-teal-300' : ''}`}
                >
                  <span className="block">{label}</span>
                  <span className="block text-[10px] opacity-70">{hint}</span>
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <p className="text-red-400 text-sm bg-red-950 border border-red-800 rounded-lg px-3 py-2">{formError}</p>
          )}

          {/* Fraud hint */}
          <div className="bg-[#1e293b] border border-slate-700 rounded-xl px-4 py-3 flex items-start gap-2.5">
            <Shield className="text-teal-500 w-4 h-4 mt-0.5 flex-shrink-0" />
            <p className="text-slate-400 text-xs leading-relaxed">
              Transactions <span className="text-amber-400 font-medium">$200 and above</span> are flagged for ScamShield intervention.
              Try <span className="text-red-400 font-mono">$500</span> to see the fraud intervention screen.
            </p>
          </div>

          <button
            type="submit"
            className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl py-4 text-base transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 shadow-lg shadow-teal-900/40"
          >
            Process Payment <ChevronRight className="w-5 h-5" />
          </button>
        </form>

        <div className="flex items-center justify-center gap-4 mt-6 text-xs text-slate-600">
          <a href="/" className="hover:text-slate-400 transition-colors">Home</a>
          <span>·</span>
          <a href="/dashboard" className="hover:text-slate-400 transition-colors">Dashboard</a>
          <span>·</span>
          <a href="/clerk" className="hover:text-slate-400 transition-colors">Clerk terminal</a>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, mono = false }: Readonly<{ label: string; value: string; mono?: boolean }>) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-slate-400">{label}</span>
      <span className={`text-white font-medium text-right ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  );
}
