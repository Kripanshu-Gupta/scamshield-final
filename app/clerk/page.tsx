'use client';
import { useState, useEffect, useCallback, Suspense } from 'react';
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

  const [step, setStep] = useState<Step>('S1');
  const [remaining, setRemaining] = useState(delaySeconds);
  const [outcome, setOutcome] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [incidentTime, setIncidentTime] = useState('');

  useEffect(() => {
    if (remaining <= 0) return;
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [remaining]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const label = `${minutes}:${String(seconds).padStart(2, '0')}`;
  const progress = delaySeconds > 0 ? remaining / delaySeconds : 0;
  const dashOffset = CIRC * (1 - progress);

  const logOutcome = useCallback(async (chosen: string) => {
    setSubmitting(true);
    setOutcome(chosen);
    try {
      await fetch(`/api/transactions/${txnId}/outcome`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome: chosen }),
      });
    } catch {
      // handle gracefully
    }
    setIncidentTime(new Date().toLocaleTimeString());
    setSubmitting(false);
    setStep('DONE');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txnId]);

  return (
    <div className="min-h-screen bg-[#111827] text-white">
      {/* Header */}
      <div className="border-b border-[#1f2937] px-6 py-4 flex items-center justify-between">
        <div>
          <p className="text-slate-500 text-xs uppercase tracking-widest mb-1">Cashier alert — internal view</p>
          <p className="text-amber-400 text-xl font-bold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" /> Scam risk detected — follow this script
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Mini timer */}
          <div className="relative w-20 h-20">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="36" fill="none" stroke="#1f2937" strokeWidth="7" />
              <circle
                cx="40" cy="40" r="36"
                fill="none"
                stroke={riskLevel === 'HIGH' ? '#ef4444' : '#f59e0b'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.9s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-sm font-bold text-white">{label}</span>
            </div>
          </div>
          <a href={`/pos?${searchParams.toString()}`} className="bg-slate-700 hover:bg-slate-600 transition-colors rounded-lg px-3 py-2 text-xs text-slate-300 flex items-center gap-1">
            POS screen <ChevronRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-6 space-y-5">
        {/* Transaction details */}
        <div className="bg-[#1a1f2e] rounded-xl p-5 border border-[#2d3748]">
          <p className="text-slate-500 text-xs uppercase tracking-widest mb-3">Transaction details</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Detail label="Card" value={cardType} />
            <Detail label="Value" value={`$${cardValue}`} />
            <Detail
              label="Risk level"
              value={
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  riskLevel === 'HIGH' ? 'bg-red-900 text-red-300' : 'bg-amber-900 text-amber-300'
                }`}>
                  {riskLevel}
                </span>
              }
            />
            <Detail label="Pattern" value={PATTERN_LABELS[scamPattern] || scamPattern} />
          </div>
          <p className="text-slate-600 text-xs mt-3">Incident ID: {txnId}</p>
        </div>

        {/* Step machine */}
        {step === 'S1' && (
          <ScriptCard
            step={1}
            title="Stay calm"
            script='"Our system needs a moment to verify this card."'
            note="Do not alarm the customer. Do not say fraud or scam yet."
            accentColor="teal"
          >
            <button onClick={() => setStep('S2')} className="btn-teal">
              Customer acknowledged — go to next step <ChevronRight className="w-4 h-4" />
            </button>
          </ScriptCard>
        )}

        {step === 'S2' && (
          <ScriptCard
            step={2}
            title="Ask the key question"
            script='"Is someone on the phone with you right now asking you to buy this gift card?"'
            note="Ask quietly. Watch for hesitation or fear — those are strong signals."
            accentColor="amber"
          >
            <div className="flex flex-col gap-2">
              <button onClick={() => setStep('S3A')} className="btn-red text-left">
                ✓ Yes — someone is on the phone
              </button>
              <button onClick={() => setStep('S3B')} className="btn-green text-left">
                ✓ No — buying for themselves
              </button>
              <button onClick={() => setStep('S3C')} className="btn-amber text-left">
                ? Unsure / no response
              </button>
            </div>
          </ScriptCard>
        )}

        {step === 'S3A' && (
          <>
            <StepBanner color="red" text="⚠ Scam likely confirmed — customer is being coached by phone" />
            <ScriptCard
              step={3}
              title="Scam confirmed — help them"
              script='"I am really glad you told me. This is a very common phone scam. Gift cards are the number one way scammers steal money. You have done nothing wrong. Please hang up the phone."'
              note=""
              accentColor="red"
            >
              <div className="flex flex-col gap-2">
                <button onClick={() => setStep('S4')} className="btn-green">
                  ✓ Customer hung up — scam stopped
                </button>
                <button onClick={() => setStep('S4')} className="btn-amber">
                  Customer insists — call manager
                </button>
              </div>
            </ScriptCard>
          </>
        )}

        {step === 'S3B' && (
          <>
            <StepBanner color="green" text="Legitimate purchase — continue monitoring" />
            <ScriptCard
              step={3}
              title="Legitimate purchase"
              script='"Thank you. The system just needs a few more minutes to complete verification. You are welcome to wait."'
              note="Continue monitoring. If they seem nervous, ask again gently."
              accentColor="teal"
            >
              <div className="flex flex-col gap-2">
                <button onClick={() => setStep('S4')} className="btn-teal">
                  Timer expired — transaction complete
                </button>
                <button onClick={() => setStep('S4')} className="btn-amber">
                  Customer left — abandoned
                </button>
              </div>
            </ScriptCard>
          </>
        )}

        {step === 'S3C' && (
          <>
            <StepBanner color="amber" text="⚠ Uncertain — watch closely. If they step away to call, contact manager." />
            <ScriptCard
              step={3}
              title="Uncertain response"
              script='"That is completely okay. The screen there has some helpful information — take your time reading it. There is no rush."'
              note="Give the customer space. If they step away to make a call, that is a strong scam signal — call your manager."
              accentColor="amber"
            >
              <div className="flex flex-col gap-2">
                <button onClick={() => setStep('S4')} className="btn-red">
                  📞 Call manager now
                </button>
                <button onClick={() => setStep('S4')} className="btn-teal">
                  Situation resolved
                </button>
              </div>
            </ScriptCard>
          </>
        )}

        {step === 'S4' && (
          <ScriptCard
            step={4}
            title="Log the outcome"
            script=""
            note="Select what happened to close this incident."
            accentColor="teal"
          >
            <div className="flex flex-col gap-3">
              <button
                onClick={() => logOutcome('ABANDONED')}
                disabled={submitting}
                className="btn-green flex items-center gap-2 justify-center disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" /> Customer left without purchasing — best outcome
              </button>
              <button
                onClick={() => logOutcome('ALLOWED')}
                disabled={submitting}
                className="btn-teal disabled:opacity-50"
              >
                Purchase completed after delay
              </button>
              <button
                onClick={() => logOutcome('ESCALATED')}
                disabled={submitting}
                className="btn-purple disabled:opacity-50"
              >
                <Phone className="w-4 h-4 inline mr-1" /> Manager handled — escalated
              </button>
            </div>
          </ScriptCard>
        )}

        {step === 'DONE' && (
          <div className="bg-[#1a1f2e] rounded-xl p-8 border border-teal-800 text-center shadow-lg">
            <Shield className="text-teal-400 w-14 h-14 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Incident closed</h2>
            <p className="text-slate-400 mb-4">
              Outcome logged: <span className="text-white font-semibold">{outcome}</span>
            </p>
            <div className="bg-[#111827] rounded-lg p-4 text-left text-sm text-slate-400 max-w-xs mx-auto mb-6">
              <p><span className="text-slate-300">Incident ID:</span> {txnId}</p>
              <p><span className="text-slate-300">Time:</span> {incidentTime}</p>
              <p><span className="text-slate-300">Outcome:</span> {outcome}</p>
            </div>
            <button
              onClick={() => { setStep('S1'); setRemaining(delaySeconds); setOutcome(''); }}
              className="btn-teal"
            >
              Reset for next customer
            </button>
          </div>
        )}
      </div>

      <style jsx>{`
        .btn-teal { @apply w-full py-3 px-4 bg-teal-700 hover:bg-teal-600 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2; }
        .btn-amber { @apply w-full py-3 px-4 bg-amber-700 hover:bg-amber-600 text-white rounded-xl font-medium transition-colors; }
        .btn-red { @apply w-full py-3 px-4 bg-red-800 hover:bg-red-700 text-white rounded-xl font-medium transition-colors; }
        .btn-green { @apply w-full py-3 px-4 bg-green-700 hover:bg-green-600 text-white rounded-xl font-medium transition-colors; }
        .btn-purple { @apply w-full py-3 px-4 bg-purple-800 hover:bg-purple-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2; }
      `}</style>
    </div>
  );
}

export default function ClerkPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#111827] flex items-center justify-center text-slate-400">Loading…</div>}>
      <ClerkScreen />
    </Suspense>
  );
}

function Detail({ label, value }: Readonly<{ label: string; value: React.ReactNode }>) {
  return (
    <div>
      <p className="text-slate-500 text-xs uppercase tracking-wide mb-1">{label}</p>
      <p className="text-white font-semibold text-sm">{value}</p>
    </div>
  );
}

function ScriptCard({
  step, title, script, note, accentColor, children,
}: Readonly<{
  step: number;
  title: string;
  script: string;
  note: string;
  accentColor: 'teal' | 'amber' | 'red';
  children: React.ReactNode;
}>) {
  const borderMap = { teal: 'border-teal-700', amber: 'border-amber-700', red: 'border-red-700' };
  const labelMap = { teal: 'text-teal-400', amber: 'text-amber-400', red: 'text-red-400' };
  return (
    <div className={`bg-[#1a1f2e] rounded-xl p-6 border-l-4 ${borderMap[accentColor]} border border-[#2d3748] shadow`}>
      <div className="flex items-center gap-2 mb-1">
        <span className={`text-xs font-bold uppercase tracking-widest ${labelMap[accentColor]}`}>Step {step}</span>
        <span className="text-slate-400 text-xs">—</span>
        <span className="text-white font-semibold">{title}</span>
      </div>
      {script && (
        <blockquote className="border-l-2 border-slate-600 pl-4 my-4 text-slate-200 text-base italic leading-relaxed">
          {script}
        </blockquote>
      )}
      {note && <p className="text-slate-500 text-xs mb-4">💡 {note}</p>}
      {children}
    </div>
  );
}

function StepBanner({ color, text }: Readonly<{ color: 'green' | 'red' | 'amber'; text: string }>) {
  const map = {
    green: 'bg-green-900/40 border-green-700 text-green-300',
    red: 'bg-red-900/40 border-red-700 text-red-300',
    amber: 'bg-amber-900/40 border-amber-700 text-amber-300',
  };
  return (
    <div className={`rounded-xl px-5 py-3 border text-sm font-medium ${map[color]}`}>{text}</div>
  );
}
