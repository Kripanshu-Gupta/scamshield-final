'use client';
import { useState, useEffect, useCallback, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle, Phone, ChevronRight, Shield } from 'lucide-react';

const PATTERN_LABELS: Record<string, string> = {
  IRS_IMPERSONATION:      'IRS impersonation',
  SSN_SCAM:               'Social Security scam',
  GRANDPARENT_SCAM:       'Grandparent / family scam',
  UTILITY_THREAT:         'Utility shutoff threat',
  TECH_SUPPORT_SCAM:      'Tech support scam',
  TECH_SUPPORT:           'Tech support scam',
  CARD_DRAINING:          'Gift card draining',
  LOTTERY_SCAM:           'Lottery or prize scam',
  ROMANCE_SCAM:           'Romance scam',
  EMPLOYEE_IMPERSONATION: 'Employee impersonation',
  RESALE_FRAUD:           'Gift card resale fraud',
  PHISHING_REDEMPTION:    'Phishing redemption portal',
  ACCOUNT_TAKEOVER:       'Account takeover',
  CARDING_ATTACK:         'Carding attack',
  BEC_FRAUD:              'Business email compromise',
  MARKETPLACE_SCAM:       'Online marketplace scam',
  INVESTMENT_SCAM:        'Investment / crypto scam',
  GOVERNMENT_GRANT:       'Government grant fraud',
  FAKE_EMPLOYMENT:        'Fake employment scam',
  SUBSCRIPTION_RENEWAL:   'Subscription renewal scam',
  API_SCRAPING:           'Automated balance scraping',
};

const FACTOR_MESSAGES: Record<string, string> = {
  customer_on_phone_during_checkout: 'Customer is on the phone — suggest asking if someone is coaching them. High scam signal.',
  high_amount_single_card: 'High single-card amount — consider pausing and escalating if other signals are present.',
  first_time_buyer_for_program: 'First-time buyer for this program — confirm intent and ask follow-up questions.',
  recent_multi_store_giftcard_inquiries: 'Multiple recent gift card inquiries — possible targeted fraud.',
  sequential_card_numbers: 'Sequential card numbers detected — may indicate automated or bulk purchases.',
  repeated_purchases_different_cards: 'Repeated purchases across cards — suspicious; consider escalation.',
  multiple_activations_same_session: 'Multiple activations in same session — stop and verify.',
  online_redemption_attempt: 'Online redemption behavior detected — advise customer to verify account security.',
  credential_mismatch: 'Credential mismatch detected — encourage verification and monitor account activity.',
  bot_velocity_pattern: 'High-velocity behavior — likely automated; escalate to manager.',
  bulk_corporate_purchase_pattern: 'Bulk corporate-like purchase pattern — validate business justification.',
  display_card_purchase: 'Display card purchase pattern — low value signals but watch for clustering.',
  unusual_card_type_for_age: 'Unusual card type for demographic — use extra caution and ask questions.',
};

const DEFAULT_FACTORS_BY_PATTERN: Record<string, string[]> = {
  IRS_IMPERSONATION: ['customer_on_phone_during_checkout','high_amount_single_card','first_time_buyer_for_program'],
  SSN_SCAM: ['customer_on_phone_during_checkout','credential_mismatch'],
  TECH_SUPPORT_SCAM: ['customer_on_phone_during_checkout','recent_multi_store_giftcard_inquiries'],
  ROMANCE_SCAM: ['repeated_purchases_different_cards','high_amount_single_card'],
  LOTTERY_SCAM: ['high_amount_single_card','customer_on_phone_during_checkout'],
  GRANDPARENT_SCAM: ['customer_on_phone_during_checkout','sequential_card_numbers'],
  UTILITY_THREAT: ['customer_on_phone_during_checkout','high_amount_single_card'],
  FAKE_EMPLOYMENT: ['bulk_corporate_purchase_pattern','first_time_buyer_for_program'],
  EMPLOYEE_IMPERSONATION: ['credential_mismatch','customer_on_phone_during_checkout'],
  INVESTMENT_SCAM: ['bot_velocity_pattern','multiple_activations_same_session'],
};

const CLERK_SUGGESTIONS: Record<string, string> = {
  IRS_IMPERSONATION: 'Ask: "Is someone on the phone asking you to pay right now?" If yes, ask them to hang up and call a trusted contact. If pressured, escalate to manager.',
  SSN_SCAM: 'Ask: "Did someone ask for your Social Security number or immediate payment?" If yes, pause the sale and escalate.',
  TECH_SUPPORT_SCAM: 'Ask: "Is someone helping you with your computer or phone?" If yes, advise to stop and do not share card codes.',
  ROMANCE_SCAM: 'Ask: "Did someone you met online ask you to buy gift cards for them?" If yes, pause and offer resources.',
  LOTTERY_SCAM: 'Ask: "Did someone promise you a prize and ask for payment via gift cards?" If yes, advise not to proceed.',
  GRANDPARENT_SCAM: 'Ask: "Did someone say a family member is in trouble and ask you to pay?" If yes, suggest calling a different family member to verify.',
  UTILITY_THREAT: 'Ask: "Did a utility company call asking for immediate payment via gift cards?" If yes, verify through official channels.',
  FAKE_EMPLOYMENT: 'Ask: "Did an employer ask you to pay to secure a job?" If yes, advise verification and pause.',
  EMPLOYEE_IMPERSONATION: 'Ask: "Did someone claiming to be bank or company staff ask you to buy gift cards?" If yes, escalate.',
  INVESTMENT_SCAM: 'Ask: "Were you instructed to pay via gift cards or crypto ATM for an investment?" If yes, stop and report.',
};

type Step = 'S1' | 'S2' | 'S3A' | 'S3B' | 'S3C' | 'S4' | 'DONE';

const CIRC = 2 * Math.PI * 36;

function ClerkScreen() {
  const searchParams  = useSearchParams();
  const txnId        = searchParams.get('id')    ?? 'TXN-2026-00482';
  const cardType     = searchParams.get('type')  ?? 'Visa Gift Card';
  const cardValue    = Number(searchParams.get('value') ?? '500');
  const riskLevel    = searchParams.get('risk')  ?? 'HIGH';
  const scamPattern  = searchParams.get('scam')  ?? 'IRS_IMPERSONATION';
  const delaySeconds = Number(searchParams.get('delay') ?? '600');

  const [step, setStep]           = useState<Step>('S1');
  const [remaining, setRemaining] = useState(delaySeconds);
  const [outcome, setOutcome]     = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [incidentTime, setIncidentTime] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const [visibleFactors, setVisibleFactors] = useState<string[]>([]);

  useEffect(() => {
    const f = searchParams.get('factors');
    const factors = f ? f.split(',').map((s) => s.trim()).filter(Boolean) : (DEFAULT_FACTORS_BY_PATTERN[scamPattern] ?? []);
    setVisibleFactors(factors);
    const timers: number[] = [];
    factors.forEach((_, i) => {
      const t = window.setTimeout(() => { setVisibleFactors((cur) => cur.slice(1)); }, 8000 + i * 400);
      timers.push(t);
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scamPattern]);

  useEffect(() => {
    if (remaining <= 0) return;
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [remaining]);

  const minutes    = Math.floor(remaining / 60);
  const seconds    = remaining % 60;
  const label      = `${minutes}:${String(seconds).padStart(2, '0')}`;
  const progress   = delaySeconds > 0 ? remaining / delaySeconds : 0;
  const dashOffset = CIRC * (1 - progress);

  const logOutcome = useCallback(async (chosen: string) => {
    setSubmitting(true);
    setOutcome(chosen);
    if (chosen === 'ESCALATED') {
      setToastVisible(true);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 4000);
    }
    try {
      await fetch(`/api/transactions/${txnId}/outcome`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Pass card details so the upsert has full data if this is a demo/mock transaction
        body: JSON.stringify({
          outcome:      chosen,
          card_type:    cardType,
          card_value:   cardValue,
          risk_level:   riskLevel,
          scam_pattern: scamPattern,
          retailer_name: searchParams.get('retailer') ?? 'Store',
        }),
      });
    } catch { /* graceful */ }
    setIncidentTime(new Date().toLocaleTimeString());
    setSubmitting(false);
    setStep('DONE');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txnId, cardType, cardValue, riskLevel, scamPattern]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (remaining > 0 || submitting) return;
      if (e.key === '1') logOutcome('ABANDONED');
      else if (e.key === '2') logOutcome('ALLOWED');
      else if (e.key === '3') logOutcome('ESCALATED');
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [remaining, submitting, logOutcome]);

  useEffect(() => { return () => { if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current); }; }, []);

  return (
    <div className="min-h-screen bg-white text-[#1e3a5f]">
      {/* Escalation toast */}
      {toastVisible && (
        <div className="fixed right-4 top-6 z-50 animate-bounce-once">
          <div className="bg-green-500 text-white px-5 py-3 rounded-xl shadow-xl border border-green-400 flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            Automated alert dispatched to Store Manager and Corporate Fraud Team.
          </div>
        </div>
      )}

      {/* Factor popups */}
      <div className="fixed right-4 top-24 z-40 flex flex-col gap-3">
        {visibleFactors.map((f) => (
          <div key={f} className="bg-amber-50 text-[#1e3a5f] px-4 py-3 rounded-xl shadow-md border border-amber-200 max-w-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm leading-relaxed">{FACTOR_MESSAGES[f] ?? f}</div>
              <button onClick={() => setVisibleFactors((cur) => cur.filter((x) => x !== f))}
                className="text-amber-400 text-xs ml-2 hover:text-amber-600 flex-shrink-0" aria-label={`Dismiss ${f}`}>✕</button>
            </div>
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="bg-[#1e3a5f] px-6 py-4 flex items-center justify-between shadow-md">
        <div>
          <p className="text-blue-200 text-xs uppercase tracking-widest mb-1">Cashier alert — internal view</p>
          <p className="text-white text-xl font-bold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-300" /> Scam risk detected — follow this script
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Mini timer */}
          <div className="relative w-20 h-20">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="36" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="7" />
              <circle cx="40" cy="40" r="36" fill="none"
                stroke={riskLevel === 'HIGH' ? '#fbbf24' : '#6ee7b7'}
                strokeWidth="7" strokeLinecap="round"
                strokeDasharray={CIRC} strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.9s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-sm font-bold text-white">{label}</span>
            </div>
          </div>
          <a href={`/pos?${searchParams.toString()}`}
            className="bg-white/10 hover:bg-white/20 transition-colors rounded-lg px-3 py-2 text-xs text-blue-200 flex items-center gap-1">
            POS screen <ChevronRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-6 space-y-5">
        {/* Transaction details */}
        <div className="bg-white rounded-xl p-5 border border-blue-100 shadow-sm">
          <p className="text-[#1e3a5f]/40 text-xs uppercase tracking-widest mb-3">Transaction details</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Detail label="Card"      value={cardType} />
            <Detail label="Value"     value={`$${cardValue}`} />
            <Detail label="Risk level" value={
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                riskLevel === 'HIGH' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
              }`}>{riskLevel}</span>
            } />
            <Detail label="Pattern" value={PATTERN_LABELS[scamPattern] || scamPattern} />
          </div>
          <p className="text-[#1e3a5f]/30 text-xs mt-3">Incident ID: {txnId}</p>
        </div>

        {/* Step machine */}
        {step === 'S1' && (
          <ScriptCard step={1} title="Stay calm" script='"Our system needs a moment to verify this card."' note="Do not alarm the customer. Do not say fraud or scam yet." accent="blue">
            <button onClick={() => setStep('S2')} className={BTN_PRIMARY}>
              Customer acknowledged — go to next step <ChevronRight className="w-4 h-4" />
            </button>
          </ScriptCard>
        )}

        {step === 'S2' && (
          <ScriptCard step={2} title="Ask the key question" script='"Is someone on the phone with you right now asking you to buy this gift card?"' note="Ask quietly. Watch for hesitation or fear — those are strong signals." accent="amber">
            {CLERK_SUGGESTIONS[scamPattern] && (
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-3 text-[#1e3a5f] text-sm">{CLERK_SUGGESTIONS[scamPattern]}</div>
            )}
            <div className="flex flex-col gap-2">
              <button onClick={() => setStep('S3A')} className={BTN_DANGER}>✓ Yes — someone is on the phone</button>
              <button onClick={() => setStep('S3B')} className={BTN_SUCCESS}>✓ No — buying for themselves</button>
              <button onClick={() => setStep('S3C')} className={BTN_WARN}>? Unsure / no response</button>
            </div>
          </ScriptCard>
        )}

        {step === 'S3A' && (
          <>
            <StepBanner color="red" text="⚠ Scam likely confirmed — customer is being coached by phone" />
            <ScriptCard step={3} title="Scam confirmed — help them" script='"I am really glad you told me. This is a very common phone scam. Gift cards are the number one way scammers steal money. You have done nothing wrong. Please hang up the phone."' note="" accent="red">
              {CLERK_SUGGESTIONS[scamPattern] && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-3 text-[#1e3a5f] text-sm">{CLERK_SUGGESTIONS[scamPattern]}</div>
              )}
              <div className="flex flex-col gap-2">
                <button onClick={() => setStep('S4')} className={BTN_SUCCESS}>✓ Customer hung up — scam stopped</button>
                <button onClick={() => setStep('S4')} className={BTN_WARN}>Customer insists — call manager</button>
              </div>
            </ScriptCard>
          </>
        )}

        {step === 'S3B' && (
          <>
            <StepBanner color="green" text="Legitimate purchase — continue monitoring" />
            <ScriptCard step={3} title="Legitimate purchase" script='"Thank you. The system just needs a few more minutes to complete verification. You are welcome to wait."' note="Continue monitoring. If they seem nervous, ask again gently." accent="blue">
              <div className="flex flex-col gap-2">
                <button onClick={() => setStep('S4')} className={BTN_PRIMARY}>Timer expired — transaction complete</button>
                <button onClick={() => setStep('S4')} className={BTN_WARN}>Customer left — abandoned</button>
              </div>
            </ScriptCard>
          </>
        )}

        {step === 'S3C' && (
          <>
            <StepBanner color="amber" text="⚠ Uncertain — watch closely. If they step away to call, contact manager." />
            <ScriptCard step={3} title="Uncertain response" script='"That is completely okay. The screen there has some helpful information — take your time reading it. There is no rush."' note="Give the customer space. If they step away to make a call, that is a strong scam signal — call your manager." accent="amber">
              {CLERK_SUGGESTIONS[scamPattern] && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-3 text-[#1e3a5f] text-sm">{CLERK_SUGGESTIONS[scamPattern]}</div>
              )}
              <div className="flex flex-col gap-2">
                <button onClick={() => { setStep('S4'); setToastVisible(true); if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current); toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 4000); }}
                  className={BTN_DANGER}>📞 Call manager now</button>
                <button onClick={() => setStep('S4')} className={BTN_PRIMARY}>Situation resolved</button>
              </div>
            </ScriptCard>
          </>
        )}

        {step === 'S4' && (
          <ScriptCard step={4} title="Log the outcome" script="" note="Select what happened to close this incident." accent="blue">
            <div className="flex flex-col gap-3">
              <button onClick={() => logOutcome('ABANDONED')} disabled={submitting}
                className={`${BTN_SUCCESS} flex items-center gap-2 justify-center disabled:opacity-50`}>
                <CheckCircle className="w-4 h-4" /> Customer left without purchasing — best outcome
              </button>
              <button onClick={() => logOutcome('ALLOWED')} disabled={submitting}
                className={`${BTN_PRIMARY} disabled:opacity-50`}>
                Purchase completed after delay
              </button>
              <button onClick={() => logOutcome('ESCALATED')} disabled={submitting}
                className={`${BTN_PURPLE} disabled:opacity-50`}>
                <Phone className="w-4 h-4 inline mr-1" /> Manager handled — escalated
              </button>
            </div>
          </ScriptCard>
        )}

        {step === 'DONE' && (
          <div className="bg-white rounded-xl p-8 border border-blue-100 text-center shadow-sm">
            <div className="bg-[#1e3a5f] rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Shield className="text-white w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-[#1e3a5f] mb-2">Incident closed</h2>
            <p className="text-[#1e3a5f]/50 mb-4">
              Outcome logged: <span className="text-[#1e3a5f] font-semibold">{outcome}</span>
            </p>
            <div className="bg-blue-50 rounded-xl p-4 text-left text-sm text-[#1e3a5f]/60 max-w-xs mx-auto mb-6 space-y-1">
              <p><span className="text-[#1e3a5f] font-medium">Incident ID:</span> {txnId}</p>
              <p><span className="text-[#1e3a5f] font-medium">Time:</span> {incidentTime}</p>
              <p><span className="text-[#1e3a5f] font-medium">Outcome:</span> {outcome}</p>
            </div>
            <button onClick={() => { window.location.href = '/'; }}
              className={BTN_PRIMARY}>
              Reset for next customer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Button styles ─────────────────────────────────────────────────────────────
const BTN_PRIMARY = 'w-full py-3 px-4 bg-[#1e3a5f] hover:bg-[#162d4a] text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2';
const BTN_WARN    = 'w-full py-3 px-4 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl font-medium transition-colors';
const BTN_DANGER  = 'w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors';
const BTN_SUCCESS = 'w-full py-3 px-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors';
const BTN_PURPLE  = 'w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2';

export default function ClerkPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#1e3a5f] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#1e3a5f]/50 text-sm">Loading…</p>
        </div>
      </div>
    }>
      <ClerkScreen />
    </Suspense>
  );
}

function Detail({ label, value }: Readonly<{ label: string; value: React.ReactNode }>) {
  return (
    <div>
      <p className="text-[#1e3a5f]/40 text-xs uppercase tracking-wide mb-1">{label}</p>
      <div className="text-[#1e3a5f] font-semibold text-sm">{value}</div>
    </div>
  );
}

function ScriptCard({ step, title, script, note, accent, children }: Readonly<{
  step: number; title: string; script: string; note: string;
  accent: 'blue' | 'amber' | 'red'; children: React.ReactNode;
}>) {
  const borderMap = { blue: 'border-l-[#1e3a5f]', amber: 'border-l-amber-500', red: 'border-l-red-500' };
  const labelMap  = { blue: 'text-[#1e3a5f]', amber: 'text-amber-600', red: 'text-red-600' };
  return (
    <div className={`bg-white rounded-xl p-6 border-l-4 ${borderMap[accent]} border border-blue-100 shadow-sm`}>
      <div className="flex items-center gap-2 mb-1">
        <span className={`text-xs font-bold uppercase tracking-widest ${labelMap[accent]}`}>Step {step}</span>
        <span className="text-[#1e3a5f]/30 text-xs">—</span>
        <span className="text-[#1e3a5f] font-semibold">{title}</span>
      </div>
      {script && (
        <blockquote className="border-l-2 border-blue-100 pl-4 my-4 text-[#1e3a5f] text-base italic leading-relaxed">
          {script}
        </blockquote>
      )}
      {note && <p className="text-[#1e3a5f]/40 text-xs mb-4">💡 {note}</p>}
      {children}
    </div>
  );
}

function StepBanner({ color, text }: Readonly<{ color: 'green' | 'red' | 'amber'; text: string }>) {
  const map = {
    green: 'bg-green-50 border-green-200 text-green-700',
    red:   'bg-red-50 border-red-200 text-red-700',
    amber: 'bg-amber-50 border-amber-200 text-amber-700',
  };
  return <div className={`rounded-xl px-5 py-3 border text-sm font-medium ${map[color]}`}>{text}</div>;
}
