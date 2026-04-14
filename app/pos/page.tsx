'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Shield, Phone, QrCode, ChevronRight, AlertTriangle } from 'lucide-react';

const CIRC = 2 * Math.PI * 70;

// ── Per-scam messaging library ────────────────────────────────────────────────
interface ScamInfo { name: string; tag: string; warning: string; steps: string[]; }

const SCAM_LIBRARY: Record<string, ScamInfo> = {
  IRS_IMPERSONATION:      { name:'IRS Impersonation Scam',       tag:'Government Impersonation', warning:'The IRS never demands payment by gift card. If someone told you to buy this to pay taxes or avoid arrest, that is a scammer.',          steps:['Hang up — IRS only contacts you by mail.','Real IRS agents do not threaten immediate arrest.','Report at ftc.gov/complaint or call 1-800-366-4484.'] },
  SSN_SCAM:               { name:'Social Security Number Scam',  tag:'Government Impersonation', warning:'Social Security Administration cannot suspend your SSN. The threat of suspension is a scare tactic used by criminals.',               steps:['Social Security will never demand instant payment.','Hang up and call SSA directly: 1-800-772-1213.','Report at oig.ssa.gov or 1-800-269-0271.'] },
  GRANDPARENT_SCAM:       { name:'Grandparent / Family Scam',    tag:'Family Emergency Fraud',   warning:'Scammers impersonate a grandchild or relative in a fake emergency. They create urgency to stop you from verifying with real family.', steps:['Call the family member directly on their known number.','Local jails never accept gift card bail payments.','Report at ftc.gov/complaint.'] },
  UTILITY_THREAT:         { name:'Utility Shutoff Threat',       tag:'Utility Impersonation',    warning:'Legitimate utility companies do not demand immediate gift card payment or threaten same-day shutoff without prior written notice.',    steps:['Hang up and call the utility using the number on your bill.','Utilities always send written notices before shutoff.','Report to your state attorney general.'] },
  TECH_SUPPORT_SCAM:      { name:'Tech Support Scam',            tag:'Tech Company Impersonation',warning:'Microsoft, Apple, and Google never contact you unsolicited to fix your device and never ask for gift cards as payment.',              steps:['Close any pop-up and restart your device.','Do not call numbers shown in browser warnings.','Report at reportfraud.ftc.gov.'] },
  CARD_DRAINING:          { name:'Gift Card Draining',           tag:'In-Store Card Theft',      warning:'Criminals open card packaging in stores to steal numbers before purchase. The card can be emptied the moment it is activated.',       steps:['Inspect packaging — reject any that look resealed.','Only buy cards from behind locked display cases if possible.','Report tampering to store management immediately.'] },
  LOTTERY_SCAM:           { name:'Lottery / Prize Scam',         tag:'Prize Fraud',              warning:'You did not win a lottery you did not enter. Demands for gift cards to "claim a prize" or pay "release fees" are always fraud.',      steps:['Legitimate sweepstakes never require payment to claim.','Hang up or delete any message making this demand.','Report at ftc.gov/complaint.'] },
  ROMANCE_SCAM:           { name:'Romance Scam',                 tag:'Online Relationship Fraud',warning:'Someone you met online who asks for gift card codes is almost certainly a scammer. They build trust over weeks before making requests.', steps:['Never send gift card codes to someone you have not met in person.','Talk to a trusted friend or family member about this relationship.','Report at ic3.gov or ftc.gov/complaint.'] },
  EMPLOYEE_IMPERSONATION: { name:'Employee Impersonation',       tag:'Workplace Fraud',          warning:'Scammers pose as managers or executives to instruct cashiers to buy and activate large gift card lots outside normal procedures.',    steps:['Verify any unusual instruction through official company channels.','No legitimate manager will demand secrecy about a gift card purchase.','Escalate to a supervisor via your internal hotline.'] },
  RESALE_FRAUD:           { name:'Gift Card Resale Fraud',       tag:'Secondary Market Fraud',   warning:'Gift cards sold through unofficial resale sites or strangers may already be drained. Buyers pay full price for empty cards.',         steps:['Only buy gift cards from official retailers or brand websites.','Avoid deals that seem too good to be true.','Report to the card brand and the platform where the card was sold.'] },
  PHISHING_REDEMPTION:    { name:'Phishing Redemption Portal',  tag:'Online Phishing',          warning:'A fake website designed to look like an official gift card portal stole your card number when you entered it for balance or redemption.', steps:['Always verify the URL before entering card details.','Bookmark official redemption pages from brand websites.','Contact the card brand directly to freeze or replace the card.'] },
  ACCOUNT_TAKEOVER:       { name:'Account Takeover',            tag:'Credential Theft',         warning:'A criminal obtained your login credentials and accessed your stored gift card balance or rewards to drain them.',                      steps:['Change your password immediately and enable 2-factor authentication.','Check other accounts that use the same password.','Report to the platform and freeze the gift card.'] },
  CARDING_ATTACK:         { name:'Carding Attack',              tag:'Automated Card Fraud',     warning:'Automated bots attempted to use this card number (likely from a stolen card list) to purchase high-value goods or gift cards.',       steps:['Contact your card issuer to report potential data breach.','Monitor your statements for further unauthorized charges.','Request a new card number from your bank.'] },
  BEC_FRAUD:              { name:'Business Email Compromise',   tag:'Corporate Fraud',          warning:'A criminal impersonated a company executive by email, instructing an employee to buy gift cards urgently and secretly.',               steps:['Always verify purchase requests via phone — not email.','No legitimate CEO will ask for secret gift card buys.','Report to the FBI Internet Crime Complaint Center at ic3.gov.'] },
  MARKETPLACE_SCAM:       { name:'Online Marketplace Scam',     tag:'E-commerce Fraud',         warning:'A fake seller required gift card payment for an item that does not exist or will never be shipped.',                                  steps:['Legitimate sellers on eBay/Facebook never request gift card payment.','Only pay through the platform\'s protected checkout.','Report the listing to the platform and at ftc.gov.'] },
  INVESTMENT_SCAM:        { name:'Investment / Crypto Scam',    tag:'Financial Fraud',          warning:'A fake investment platform required a gift card "deposit" to unlock profits or withdraw funds. The platform and profits are fake.',    steps:['No legitimate investment platform accepts gift card deposits.','Stop all contact with the "advisor" immediately.','Report at investor.gov and ftc.gov/complaint.'] },
  GOVERNMENT_GRANT:       { name:'Government Grant Fraud',      tag:'Government Impersonation', warning:'There is no government grant requiring a gift card processing fee. All government grants are free and announced publicly.',           steps:['Government agencies never ask for payment to receive benefits.','Verify grants at grants.gov — the official site.','Report at ftc.gov/complaint.'] },
  FAKE_EMPLOYMENT:        { name:'Fake Employment Scam',        tag:'Employment Fraud',         warning:'A fake employer sent a check to buy gift cards as part of a "job." The check will bounce and you will owe the full amount.',         steps:['Employers never send checks and ask you to resend money.','Banks must accept checks but can reverse them weeks later.','Report to your state labor board and ftc.gov.'] },
  SUBSCRIPTION_RENEWAL:  { name:'Subscription Renewal Scam',   tag:'Tech Support Fraud',       warning:'A fake renewal notice demanded gift card payment to "verify" or cancel a subscription. This is a well-known scam tactic.',           steps:['Check your actual subscriptions at your bank or account settings.','Call the company directly — never call numbers in unsolicited emails.','Report at reportfraud.ftc.gov.'] },
  API_SCRAPING:           { name:'Automated Balance Scraping',  tag:'Technical Card Fraud',     warning:'Automated tools enumerated this card number to check its balance. This is a technical attack against gift card systems.',            steps:['Contact the card brand — this card may already be compromised.','Ask the brand to issue a replacement card.','Report to the card brand\'s security team.'] },
};

const DEFAULT_SCAM: ScamInfo = {
  name: 'Suspected Gift Card Fraud',
  tag:  'RISK Team Alert',
  warning: 'Our fraud detection systems have flagged this transaction. If someone is pressuring you to buy this card — a stranger, a caller, or an online contact — please pause and read the information below.',
  steps: ['Gift card payments to strangers are almost always scams.','Government agencies, utilities, and tech companies never ask for gift card payment.','Take your time — you are not in trouble.'],
};

const DEMO_TXN = {
  id: 'demo', transaction_id: 'TXN-2026-00482',
  card_value: 500, card_type: 'Visa Gift Card',
  risk_level: 'HIGH', delay_seconds: 600, retailer_name: 'CVS Pharmacy',
};

interface TxnData {
  id: string; transaction_id: string; card_value: number;
  card_type: string; risk_level: string; delay_seconds: number; retailer_name: string;
}

function PosScreen() {
  const searchParams = useSearchParams();
  const txnId        = searchParams.get('id');
  const urlValue     = searchParams.get('value');
  const urlType      = searchParams.get('type');
  const urlDelay     = searchParams.get('delay');
  const urlRisk      = searchParams.get('risk');
  const urlRetailer  = searchParams.get('retailer');
  const urlScam      = searchParams.get('scam') ?? '';
  const urlRiskScore = searchParams.get('risk_score');
  const urlDecision  = searchParams.get('decision') ?? 'FLAG';
  const urlRef       = searchParams.get('ref') ?? '';

  const scamInfo = SCAM_LIBRARY[urlScam] ?? DEFAULT_SCAM;

  const [txn, setTxn] = useState<TxnData>({
    ...DEMO_TXN,
    card_value:    urlValue    ? Number(urlValue)    : DEMO_TXN.card_value,
    card_type:     urlType     ?? DEMO_TXN.card_type,
    delay_seconds: urlDelay    ? Number(urlDelay)    : DEMO_TXN.delay_seconds,
    risk_level:    urlRisk     ?? DEMO_TXN.risk_level,
    retailer_name: urlRetailer ?? DEMO_TXN.retailer_name,
  });

  const [remaining,     setRemaining]     = useState(urlDelay ? Number(urlDelay) : DEMO_TXN.delay_seconds);
  const [overrideReady, setOverrideReady] = useState(false);
  const [showModal,     setShowModal]     = useState(false);
  const [overrideDone,  setOverrideDone]  = useState(false);
  const [earlyClick,    setEarlyClick]    = useState(false);
  const [sessionId,     setSessionId]     = useState('demo-session');

  // Create a real session so the portal receives this transaction's actual data
  useEffect(() => {
    fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transactionId: txnId ?? '',
        cardValue:     urlValue   ? Number(urlValue)   : DEMO_TXN.card_value,
        retailerName:  urlRetailer ?? DEMO_TXN.retailer_name,
        scamPattern:   urlScam    || 'NORMAL',
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { sessionId?: string } | null) => { if (json?.sessionId) setSessionId(json.sessionId); })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!txnId || txnId === 'demo' || txnId.startsWith('mock')) return;
    fetch(`/api/transactions/${txnId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json?.data) return;
        const d = json.data as TxnData;
        setTxn({
          id: d.id, transaction_id: d.transaction_id,
          card_value:    urlValue ? Number(urlValue) : d.card_value,
          card_type:     urlType  ?? d.card_type,
          risk_level:    urlRisk  ?? d.risk_level,
          delay_seconds: urlDelay ? Number(urlDelay) : (d.delay_seconds || 600),
          retailer_name: urlRetailer ?? d.retailer_name,
        });
        if (!urlDelay) setRemaining(d.delay_seconds || 600);
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txnId]);

  useEffect(() => {
    if (remaining <= 0) { setOverrideReady(true); return; }
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [remaining]);

  const minutes    = Math.floor(remaining / 60);
  const seconds    = remaining % 60;
  const label      = `${minutes}:${String(seconds).padStart(2, '0')}`;
  const progress   = txn.delay_seconds > 0 ? remaining / txn.delay_seconds : 0;
  const dashOffset = CIRC * (1 - progress);

  if (overrideDone) {
    return (
      <div className="min-h-screen bg-[#0a2540] flex items-center justify-center p-6">
        <div className="bg-[#0d2d4a] border border-teal-800 rounded-2xl p-10 max-w-md w-full text-center shadow-xl">
          <Shield className="text-teal-400 w-16 h-16 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Purchase Proceeding</h2>
          <p className="text-slate-300 text-sm mb-6">Your purchase is now being processed. Please see the cashier.</p>
          <a href="/" className="bg-teal-700 hover:bg-teal-600 text-white px-6 py-3 rounded-xl font-medium text-sm transition-colors inline-block">
            New transaction →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a2540] text-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#1a3a5c]">
        <div className="flex items-center gap-3">
          <Shield className="text-teal-400 w-7 h-7" />
          <div>
            <p className="font-bold text-lg text-white leading-tight">ScamShield protection active</p>
            <p className="text-slate-400 text-sm">Your card activation is paused for your safety</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-teal-300">${txn.card_value.toFixed(2)}</span>
          <p className="text-xs text-slate-400">{txn.card_type}</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row flex-1 gap-6 p-6 max-w-5xl mx-auto w-full">
        {/* Left column */}
        <div className="flex-1 flex flex-col gap-6">

          {/* Scam type banner */}
          {urlScam && (
            <div className="bg-red-950/60 border border-red-800 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="text-red-400 w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-300 text-xs font-bold uppercase tracking-wider mb-0.5">{scamInfo.tag}</p>
                <p className="text-white font-semibold text-sm">{scamInfo.name}</p>
                <p className="text-red-200 text-xs mt-1 leading-relaxed">{scamInfo.warning}</p>
              </div>
            </div>
          )}

          {/* Timer */}
          <div className="bg-[#0d2d4a] rounded-2xl p-8 flex flex-col items-center shadow-lg border border-[#1a3a5c]">
            <p className="text-slate-400 text-sm mb-4 uppercase tracking-widest">Verification Timer</p>
            <div className="relative w-48 h-48">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="70" fill="none" stroke="#1e3a5f" strokeWidth="10" />
                <circle cx="80" cy="80" r="70" fill="none"
                  stroke={txn.risk_level === 'HIGH' ? '#14b8a6' : '#f59e0b'}
                  strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={CIRC} strokeDashoffset={dashOffset}
                  style={{ transition: 'stroke-dashoffset 0.9s linear' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-mono font-bold text-teal-300">{label}</span>
                <span className={`text-xs mt-1 font-bold px-2 py-0.5 rounded-full ${
                  txn.risk_level === 'HIGH'   ? 'bg-red-900 text-red-300' :
                  txn.risk_level === 'MEDIUM' ? 'bg-amber-900 text-amber-300'
                                              : 'bg-green-900 text-green-300'
                }`}>{txn.risk_level} RISK</span>
              </div>
            </div>
            <p className="text-white font-semibold text-lg mt-5">Please read this carefully</p>
            <p className="text-slate-400 text-sm text-center mt-2 max-w-xs">
              Your card activation is temporarily paused. This is for your protection — not a problem.
            </p>
          </div>

          {/* Scam-specific action steps */}
          <div className="bg-[#0d2d4a] rounded-2xl p-6 shadow-lg border border-[#1a3a5c] space-y-3">
            <p className="text-slate-300 text-sm font-semibold mb-1">What to do right now:</p>
            {scamInfo.steps.map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold mt-0.5 ${
                  i === 0 ? 'bg-amber-500 text-black' : i === 1 ? 'bg-teal-600 text-white' : 'bg-blue-600 text-white'
                }`}>{i + 1}</span>
                <p className="text-slate-300 text-sm leading-relaxed">{step}</p>
              </div>
            ))}
          </div>

          {/* Helpline */}
          <div className="bg-[#0d2d4a] rounded-2xl p-4 border border-[#1a3a5c] flex items-center gap-3 shadow">
            <Phone className="text-teal-400 w-5 h-5 flex-shrink-0" />
            <p className="text-sm text-slate-300">
              <span className="text-white font-semibold">National Scam Helpline:</span>{' '}
              <a href="tel:18773824357" className="text-teal-400 hover:underline">1-877-382-4357</a>
            </p>
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6 w-full lg:w-72">
          {/* Transaction details */}
          <div className="bg-[#0d2d4a] rounded-2xl p-5 border border-[#1a3a5c] shadow-lg">
            <p className="text-slate-500 text-xs uppercase tracking-widest mb-3">Transaction Details</p>
            <div className="space-y-2 text-sm">
              <TxnRow label="Retailer"  value={txn.retailer_name} />
              <TxnRow label="Card type" value={txn.card_type} />
              <TxnRow label="Amount"    value={`$${txn.card_value.toFixed(2)}`} highlight />
              {urlRiskScore && (
                <div className="flex justify-between items-center py-0.5">
                  <span className="text-slate-400">Risk score</span>
                  <span className="font-mono text-white font-semibold">
                    {urlRiskScore}
                    <span className="text-slate-500 font-normal">/1000</span>
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-400">Decision</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  urlDecision === 'FLAG'
                    ? 'bg-red-900 text-red-300'
                    : 'bg-green-900 text-green-300'
                }`}>{urlDecision}</span>
              </div>
              <TxnRow label="Ref ID"    value={urlRef || txn.transaction_id} mono />
            </div>
          </div>

          {/* QR Code section */}
          <div className="bg-[#0d2d4a] rounded-2xl p-6 flex flex-col items-center shadow-lg border border-[#1a3a5c]">
            <div className="flex items-center gap-2 mb-3">
              <QrCode className="text-teal-400 w-5 h-5" />
              <p className="font-semibold text-white">Scan for help</p>
            </div>
            <div className="bg-white rounded-xl p-3 mb-3"><QrCodeSvg /></div>
            <p className="text-teal-400 text-xs font-mono">scamshield.bhn.com/help</p>
            <p className="text-slate-400 text-xs mt-1 text-center">Opens on your phone — free, no login</p>
            <a href={`/portal/${sessionId}?scam=${encodeURIComponent(urlScam)}&value=${txn.card_value}&retailer=${encodeURIComponent(txn.retailer_name)}`}
              className="mt-3 w-full text-center bg-teal-600 hover:bg-teal-500 text-white rounded-lg py-2 text-sm font-medium transition-colors flex items-center justify-center gap-1">
              Open portal <ChevronRight className="w-4 h-4" />
            </a>
          </div>

          {/* Override button */}
          <div className="bg-[#0d2d4a] rounded-2xl p-5 border border-[#1a3a5c] shadow-lg">
            <p className="text-slate-500 text-xs mb-3 text-center uppercase tracking-wide">Merchant override</p>
            {earlyClick && (
              <p className="text-amber-400 text-xs text-center mb-2">Please wait — the verification is still running.</p>
            )}
            <button
              onClick={() => {
                if (!overrideReady) { setEarlyClick(true); setTimeout(() => setEarlyClick(false), 3000); return; }
                setShowModal(true);
              }}
              className={`w-full py-3 rounded-xl text-sm font-medium transition-all border ${
                overrideReady
                  ? 'border-slate-500 text-slate-300 hover:border-slate-300 hover:text-white cursor-pointer'
                  : 'border-slate-700 text-slate-600 cursor-not-allowed'
              }`}
            >
              {overrideReady ? 'I understand the warning — this is a legitimate purchase' : `Override available in ${label}`}
            </button>
          </div>

          {/* Clerk button */}
          {(() => {
            const p = new URLSearchParams();
            if (txnId)     p.set('id',    txnId);
            if (urlScam)   p.set('scam',  urlScam);
            if (urlValue)  p.set('value', urlValue);
            if (urlType)   p.set('type',  urlType);
            if (urlDelay)  p.set('delay', urlDelay);
            if (urlRisk)   p.set('risk',  urlRisk);
            return (
              <a href={`/clerk?${p.toString()}`} className="bg-amber-600 hover:bg-amber-500 transition-colors rounded-2xl p-4 text-center shadow-lg border border-amber-700">
                <p className="text-white font-semibold text-sm">Cashier terminal →</p>
                <p className="text-amber-200 text-xs mt-1">Staff-only view</p>
              </a>
            );
          })()}
        </div>
      </div>

      {/* Override Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <div className="bg-[#0d2d4a] border border-slate-600 rounded-2xl max-w-md w-full p-8 shadow-2xl">
            <h2 className="text-white text-2xl font-bold mb-3">Are you sure?</h2>
            <p className="text-slate-300 text-sm leading-relaxed mb-6">
              You have read our warning. If you still want to buy this card, we will allow it. But please — if anyone on the phone told you to do this, hang up first.
            </p>
            <div className="flex flex-col gap-3">
              <button onClick={() => { setShowModal(false); setOverrideDone(true); }}
                className="w-full py-3 bg-red-700 hover:bg-red-600 text-white rounded-xl font-medium transition-colors">
                Yes, proceed with purchase
              </button>
              <button onClick={() => setShowModal(false)}
                className="w-full py-3 bg-teal-700 hover:bg-teal-600 text-white rounded-xl font-medium transition-colors">
                Cancel — I want to think about this
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TxnRow({ label, value, highlight = false, mono = false }: Readonly<{ label: string; value: string; highlight?: boolean; mono?: boolean }>) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-slate-400 flex-shrink-0">{label}</span>
      <span className={`font-medium text-right ${highlight ? 'text-teal-300 font-bold' : 'text-white'} ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  );
}

function QrCodeSvg() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="120" fill="white" />
      <rect x="10" y="10" width="35" height="35" fill="black" rx="2" /><rect x="15" y="15" width="25" height="25" fill="white" rx="1" /><rect x="20" y="20" width="15" height="15" fill="black" rx="1" />
      <rect x="75" y="10" width="35" height="35" fill="black" rx="2" /><rect x="80" y="15" width="25" height="25" fill="white" rx="1" /><rect x="85" y="20" width="15" height="15" fill="black" rx="1" />
      <rect x="10" y="75" width="35" height="35" fill="black" rx="2" /><rect x="15" y="80" width="25" height="25" fill="white" rx="1" /><rect x="20" y="85" width="15" height="15" fill="black" rx="1" />
      <rect x="55" y="55" width="4" height="4" fill="black" /><rect x="63" y="55" width="4" height="4" fill="black" /><rect x="71" y="55" width="4" height="4" fill="black" />
      <rect x="55" y="63" width="4" height="4" fill="black" /><rect x="67" y="63" width="4" height="4" fill="black" /><rect x="71" y="63" width="4" height="4" fill="black" />
      <rect x="59" y="67" width="4" height="4" fill="black" /><rect x="55" y="71" width="4" height="4" fill="black" /><rect x="63" y="71" width="4" height="4" fill="black" /><rect x="71" y="71" width="4" height="4" fill="black" />
    </svg>
  );
}

export default function PosPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a2540] flex items-center justify-center">
        <Shield className="text-teal-400 w-14 h-14 animate-pulse" />
      </div>
    }>
      <PosScreen />
    </Suspense>
  );
}
