'use client';
import { useState, useEffect, useCallback, use, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Shield, CheckCircle, Phone, ExternalLink, ChevronRight, ChevronLeft, AlertTriangle, Globe } from 'lucide-react';

// ─── Per-pattern content ───────────────────────────────────────────────────

interface PatternContent {
  label: string;
  scammerScript: string;
  howItWorks: string;
  urgencyTactic: string;
  hangUpStep: string;
  reportLink: string;
  reportLabel: string;
}

const PATTERNS: Record<string, PatternContent> = {
  IRS_IMPERSONATION: {
    label: 'IRS / Government Payment Scam',
    scammerScript: '"You owe back taxes. You will be arrested today unless you pay immediately. Buy gift cards and give us the numbers to clear your debt and avoid jail."',
    howItWorks: 'Scammers impersonate IRS or government agents and threaten arrest or fines unless you pay immediately. They use official-sounding language and fake case numbers to seem legitimate. The IRS never contacts taxpayers by phone to demand immediate payment — they always send official written notices first.',
    urgencyTactic: 'Threats of immediate arrest, deportation, or license suspension to prevent you from thinking clearly or consulting anyone.',
    hangUpStep: 'Hang up immediately — the IRS will never call demanding gift card payment.',
    reportLink: 'https://www.tigta.gov/hotline',
    reportLabel: 'Report to IRS TIGTA Hotline',
  },
  SSN_SCAM: {
    label: 'Social Security Number Scam',
    scammerScript: '"Your Social Security number has been suspended due to suspicious activity. To avoid arrest, you must verify your identity and pay a security deposit using gift cards immediately."',
    howItWorks: 'Fraudsters pretend to be Social Security Administration agents and claim your SSN is linked to criminal activity. They demand payment to "clear" your name or reactivate benefits. The SSA will never suspend your SSN or demand payment by phone.',
    urgencyTactic: 'Claims of suspended benefits or impending arrest unless immediate payment is made to "verify" your identity.',
    hangUpStep: 'Hang up — the SSA never demands gift card payments or threatens arrest.',
    reportLink: 'https://oig.ssa.gov/report/',
    reportLabel: 'Report to SSA Office of Inspector General',
  },
  TECH_SUPPORT: {
    label: 'Tech Support Phone Scam',
    scammerScript: '"Your computer has been hacked. Your bank accounts are at risk. Buy gift cards right now so our technicians can protect your money and restore your system."',
    howItWorks: 'Callers pose as Microsoft, Apple, or antivirus companies and claim your device is infected. They ask for remote access or payment to "fix" a problem that does not exist. No legitimate tech company will ever call you unsolicited to demand gift card payment.',
    urgencyTactic: 'Pop-up warnings, fake error messages, and alarming claims that your device is compromised and bank accounts are draining.',
    hangUpStep: 'Hang up and close any remote access programs immediately.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
  ROMANCE_SCAM: {
    label: 'Online Romance Scam',
    scammerScript: '"I love you deeply, but I am stuck abroad and in serious trouble. Please buy gift cards and send me the numbers so I can come home to you. I will pay you back everything."',
    howItWorks: 'Scammers build romantic relationships online over weeks or months, then invent a crisis requiring money. They use stolen photos, fake identities, and emotional manipulation. Someone you have never met in person will never legitimately ask you for gift cards.',
    urgencyTactic: 'Emotional pressure, declarations of love, and urgent life-threatening situations (medical emergency, stranded abroad, legal trouble) that only you can solve.',
    hangUpStep: 'Stop all contact and do not send any money or card numbers.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
  LOTTERY_SCAM: {
    label: 'Lottery or Prize Scam',
    scammerScript: '"Congratulations — you have won a major prize worth $50,000! To claim your winnings, you must pay a small processing fee right now using gift cards."',
    howItWorks: 'You receive a call or message saying you won a prize, lottery, or sweepstakes you never entered. To collect, you must pay taxes or fees upfront via gift cards. Legitimate prizes never require upfront payment — if you won, fees are deducted from the prize.',
    urgencyTactic: 'Excitement and time pressure — "Claim within 24 hours or forfeit your prize."',
    hangUpStep: 'Hang up — legitimate lotteries never ask for upfront payment.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
  GRANDPARENT_SCAM: {
    label: 'Grandparent Scam',
    scammerScript: '"Grandma, it\'s me — I\'m in jail and I need bail money right now. Please buy some gift cards and read me the numbers. Don\'t tell Mom and Dad."',
    howItWorks: 'A caller impersonates a grandchild (or pretends to be their lawyer or police officer) claiming the grandchild is in legal, medical, or financial trouble. They beg for secrecy to prevent worry. Always independently call the grandchild\'s known number before sending money.',
    urgencyTactic: 'Secrecy demands and emotional urgency — "Don\'t tell anyone or it will make things worse."',
    hangUpStep: 'Hang up and call your grandchild directly on a number you already know.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
  UTILITY_THREAT: {
    label: 'Utility Shutoff Threat',
    scammerScript: '"This is your electric company. Your account is severely overdue. Unless you pay $400 in gift cards within the next 30 minutes, your power will be shut off today."',
    howItWorks: 'Scammers impersonate utility companies and threaten immediate service disconnection unless payment is made via gift cards. Real utility companies send written notices by mail and never accept gift card payments.',
    urgencyTactic: 'Threat of immediate power, water, or gas shutoff within hours unless payment is made.',
    hangUpStep: 'Hang up and call your utility company at the official number on your bill.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
  FAKE_EMPLOYMENT: {
    label: 'Fake Job / Employment Scam',
    scammerScript: '"Congratulations on your job offer! Before you start, you need to buy equipment cards worth $500 to cover your supplies. We will reimburse you in your first paycheck."',
    howItWorks: 'Scammers post fake job listings or contact you unexpectedly about a job and ask you to buy gift cards for "equipment," "training," or "background check" fees. Legitimate employers never ask new hires to purchase gift cards.',
    urgencyTactic: 'Job offer excitement and urgency — "Buy the cards today or we will offer the position to someone else."',
    hangUpStep: 'Stop — no legitimate employer asks you to buy gift cards.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
  EMPLOYEE_IMPERSONATION: {
    label: 'Bank / Employee Impersonation',
    scammerScript: '"This is your bank\'s fraud department. Your account is compromised. To secure your funds, transfer them to a safe account by purchasing gift cards immediately."',
    howItWorks: 'Fraudsters claim to be your bank, credit union, or a store employee and say your account or card is at risk. They instruct you to buy gift cards to "protect" your money. Your bank will never ask you to protect funds by buying gift cards.',
    urgencyTactic: 'Claims that your money is being stolen right now and only immediate gift card purchase will stop the theft.',
    hangUpStep: 'Hang up and call your bank at the official number on the back of your card.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
  INVESTMENT_SCAM: {
    label: 'Investment / Crypto Scam',
    scammerScript: '"I can guarantee 300% returns on your investment. Send your seed money via gift cards or a crypto ATM today — the window closes in 24 hours."',
    howItWorks: 'Scammers promise high investment returns and instruct victims to send money via gift cards, wire transfer, or crypto ATM. Once the money is sent, the "returns" never materialize. Legitimate investments are never funded through gift card purchases.',
    urgencyTactic: 'FOMO and artificial time pressure — "This exclusive opportunity closes tonight."',
    hangUpStep: 'Do not send any money — contact a licensed financial advisor first.',
    reportLink: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/investment-fraud',
    reportLabel: 'Report to SEC / Investor.gov',
  },
  CRYPTO_ATM: {
    label: 'Crypto ATM Scam',
    scammerScript: '"Go to the Bitcoin ATM at the nearest convenience store. Deposit $500 and send it to this wallet address to secure your account or claim your prize."',
    howItWorks: 'Scammers direct victims to crypto ATMs to convert cash into cryptocurrency and send it to a fraudulent wallet. This is used across many scam types (IRS, lottery, tech support) as an alternative to gift cards. Crypto transactions are irreversible.',
    urgencyTactic: 'Urgency combined with real-time phone guidance, keeping the victim on the line while they walk to and use the ATM.',
    hangUpStep: 'Hang up — walk away from the crypto ATM.',
    reportLink: 'https://reportfraud.ftc.gov/',
    reportLabel: 'Report to the FTC',
  },
};

const DEFAULT_PATTERN: PatternContent = PATTERNS.IRS_IMPERSONATION;

// ─── Pattern detail tabs ───────────────────────────────────────────────────

const PATTERN_DETAILS: Record<string, { victim: string; clerk: string; prevention: string; reporting: string }> = {
  IRS_IMPERSONATION: {
    victim: 'The IRS never calls demanding immediate gift card payment. If you receive such a call, hang up. Verify any tax issues directly at irs.gov or by calling 1-800-829-1040.',
    clerk: 'Ask: "Is someone on the phone asking you to pay taxes with gift cards right now?" If yes, advise hanging up and offer to call a manager for support.',
    prevention: 'Always verify IRS contact through official written notices. Never pay taxes via gift cards, wire transfer, or crypto. The IRS always mails correspondence first.',
    reporting: 'Report IRS impersonation to the Treasury Inspector General: tigta.gov or 1-800-366-4484. Also file with reportfraud.ftc.gov.',
  },
  SSN_SCAM: {
    victim: 'The SSA never suspends your SSN by phone or demands gift card payment. Hang up and call the SSA directly at 1-800-772-1213.',
    clerk: 'Ask: "Did someone claim your Social Security number is suspended?" If yes, pause the sale and offer to contact a manager.',
    prevention: 'Your SSN cannot be suspended. Caller ID can be faked. Never give out your SSN or pay via gift card to verify your identity.',
    reporting: 'Report to the SSA Office of Inspector General at oig.ssa.gov or call 1-800-269-0271.',
  },
  TECH_SUPPORT: {
    victim: 'Microsoft, Apple, and other tech companies do not call you unsolicited. Close any remote access sessions immediately and change your passwords.',
    clerk: 'Ask: "Is someone guiding you through your computer right now?" If yes, advise disconnecting and not sharing card numbers.',
    prevention: 'Never grant remote access in response to an unsolicited call. Real tech support is initiated by you, not them.',
    reporting: 'Report to the FTC at reportfraud.ftc.gov and to the FBI Internet Crime Complaint Center at ic3.gov.',
  },
  ROMANCE_SCAM: {
    victim: 'Someone you have never met in person asking for money is almost always a scam. Talk to a trusted friend or family member before sending anything.',
    clerk: 'Ask: "Is this for someone you met online who you have never met in person?" If yes, pause and offer fraud resources.',
    prevention: 'Reverse-image-search profile photos. Never send money to someone you have not met in person regardless of how long you have spoken online.',
    reporting: 'Report to the FTC at reportfraud.ftc.gov and to the platform (dating app, social media) where you met them.',
  },
  LOTTERY_SCAM: {
    victim: 'You cannot win a lottery you did not enter. Real prizes never require upfront fees. If it sounds too good to be true, it is a scam.',
    clerk: 'Ask: "Did someone tell you that you won a prize and need to pay fees?" If yes, advise not to proceed.',
    prevention: 'Never pay to collect a prize. Verify any prize claims through the official organization\'s website.',
    reporting: 'Report to your state attorney general and to the FTC at reportfraud.ftc.gov.',
  },
  GRANDPARENT_SCAM: {
    victim: 'Hang up and independently call the family member on a number you already have. Do not use numbers provided by the caller.',
    clerk: 'Ask: "Are you buying these cards because a family member called saying they need help?" Suggest verifying by calling the family member directly.',
    prevention: 'Establish a family "safe word" used only in real emergencies. Always verify urgent requests independently before sending money.',
    reporting: 'Report to local police and the FTC. If elderly, contact Adult Protective Services in your state.',
  },
  UTILITY_THREAT: {
    victim: 'Utility companies always send payment notices by mail before disconnecting service. They never accept gift cards as payment.',
    clerk: 'Ask: "Did a utility company call threatening shutoff unless you pay with gift cards?" Advise calling the utility\'s official number.',
    prevention: 'Keep the official customer service number for your utilities. Real disconnection notices arrive by mail with payment options.',
    reporting: 'Report to your state public utilities commission and the FTC at reportfraud.ftc.gov.',
  },
  FAKE_EMPLOYMENT: {
    victim: 'No legitimate employer asks you to buy gift cards before you start. Research any company thoroughly and verify job offers through official channels.',
    clerk: 'Ask: "Did an employer ask you to buy gift cards for job supplies or training?" Pause and offer fraud guidance.',
    prevention: 'Research companies on BBB.org and LinkedIn. Legitimate job offers have formal written contracts and never require upfront gift card purchases.',
    reporting: 'Report to the FTC and to the job platform where you found the listing (Indeed, LinkedIn, etc.).',
  },
  EMPLOYEE_IMPERSONATION: {
    victim: 'Your bank will never ask you to protect your money by buying gift cards. If in doubt, hang up and call the number on the back of your card.',
    clerk: 'Ask: "Did someone claiming to be from your bank ask you to buy gift cards?" Pause immediately and escalate.',
    prevention: 'Banks use secure messaging apps and official statements, not phone calls demanding gift card purchases.',
    reporting: 'Report to your bank\'s official fraud line and to the FTC at reportfraud.ftc.gov.',
  },
  INVESTMENT_SCAM: {
    victim: 'Guaranteed high returns are a red flag. Never send investment money via gift cards or crypto ATMs without verifying with a licensed financial advisor.',
    clerk: 'Ask: "Did someone promise investment returns and ask you to pay with gift cards?" Advise consulting a financial advisor.',
    prevention: 'Verify investment offers through SEC EDGAR (sec.gov/edgar) and FINRA BrokerCheck. Never invest via gift cards.',
    reporting: 'Report to the SEC at sec.gov/tcr, FINRA, and the FTC.',
  },
  CRYPTO_ATM: {
    victim: 'Any instruction to use a crypto ATM combined with an urgent phone call is a scam. Walk away from the machine.',
    clerk: 'Ask: "Is someone on the phone directing you to use a crypto ATM right now?" Advise stopping immediately.',
    prevention: 'Crypto transfers are irreversible. If someone calls to direct you to a crypto ATM, it is always a scam.',
    reporting: 'Report to the FTC and to the crypto ATM operator. File an IC3 complaint at ic3.gov.',
  },
};

type PatternTab = 'victim' | 'clerk' | 'prevention' | 'reporting';

function PatternTabs({ patternKey }: { patternKey: string }) {
  const [tab, setTab] = useState<PatternTab>('victim');
  const details = PATTERN_DETAILS[patternKey] ?? PATTERN_DETAILS.IRS_IMPERSONATION;
  const tabs: { key: PatternTab; label: string }[] = [
    { key: 'victim', label: 'For You' },
    { key: 'clerk', label: 'Clerk Script' },
    { key: 'prevention', label: 'Prevention' },
    { key: 'reporting', label: 'Reporting' },
  ];
  return (
    <div className="bg-white border border-blue-200 rounded-xl overflow-hidden">
      <div className="flex border-b border-blue-100">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 py-2 text-xs font-semibold transition-colors ${
              tab === t.key
                ? 'bg-[#1e3a5f] text-white'
                : 'bg-blue-50 text-[#1e3a5f] hover:bg-blue-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="p-4 text-sm text-[#1e3a5f] leading-relaxed">
        {details[tab]}
      </div>
    </div>
  );
}

// ─── Types ─────────────────────────────────────────────────────────────────

interface SessionData {
  sessionId: string;
  transactionId: string;
  cardValue: number;
  retailerName: string;
  scamPattern: string;
  createdAt: string;
  cardActivated: boolean;
  balanceLoaded: boolean;
  numbersShared: boolean;
}

const SESSION_DURATION = 28 * 60;

// ─── Main portal content ───────────────────────────────────────────────────

function PortalContent({ sessionId }: Readonly<{ sessionId: string }>) {
  const searchParams  = useSearchParams();
  const urlScam       = searchParams.get('scam')     ?? '';
  const urlValue      = searchParams.get('value')    ?? '';
  const urlRetailer   = searchParams.get('retailer') ?? '';
  const [step, setStep]       = useState(1);
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timerSecs, setTimerSecs] = useState(SESSION_DURATION);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}`);
      if (res.ok) {
        const json = await res.json();
        setSession(json.data);
      }
    } catch {
      // fallback to URL params
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => { fetchSession(); }, [fetchSession]);

  useEffect(() => {
    if (timerSecs <= 0) return;
    const id = setInterval(() => setTimerSecs((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [timerSecs]);

  const timerMin   = Math.floor(timerSecs / 60);
  const timerSec   = timerSecs % 60;
  const timerLabel = `${timerMin}:${String(timerSec).padStart(2, '0')}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#1e3a5f] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-[#1e3a5f]">Loading your protection page…</p>
        </div>
      </div>
    );
  }

  const patternKey = urlScam || (session?.scamPattern && session.scamPattern !== 'NORMAL' ? session.scamPattern : '') || 'IRS_IMPERSONATION';
  const pc         = PATTERNS[patternKey] ?? DEFAULT_PATTERN;
  const retailer   = urlRetailer || session?.retailerName || 'the store';
  const cardValue  = urlValue ? Number(urlValue) : (session?.cardValue || 500);

  // Clerk terminal URL — used at step 5 so customer can hand device back
  const clerkParams = new URLSearchParams({
    id:      session?.transactionId || sessionId,
    scam:    patternKey,
    value:   String(cardValue),
    risk:    'HIGH',
    retailer,
  });
  const clerkUrl = `/clerk?${clerkParams.toString()}`;

  const downloadSummary = () => {
    const text = [
      'ScamShield 2.0 — Incident Summary',
      '===================================',
      `Date: ${new Date().toLocaleString()}`,
      `Retailer: ${retailer}`,
      `Card value: $${cardValue}`,
      `Scam type: ${pc.label}`,
      '',
      'Card status:',
      '  Card activated: NO — safe',
      '  Balance loaded: NO — safe',
      '  Numbers shared: NO — safe',
      '',
      'Resources:',
      `  ${pc.reportLabel}: ${pc.reportLink}`,
      '  National Scam Helpline: 1-877-382-4357',
      '  AARP Fraud Watch: 1-877-908-3360',
      '',
      'Generated by ScamShield 2.0 by BHN',
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'scamshield-incident.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-white" style={{ maxWidth: '100vw' }}>

      {/* ── Sticky header ─────────────────────────────────────────────── */}
      <div className="bg-[#1e3a5f] px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-md">
        <Shield className="text-white w-6 h-6" />
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-3 py-1 bg-white/10 border border-white/30 rounded-md text-white text-sm hover:bg-white/20 transition-colors">
            <Globe className="w-4 h-4" />
            <span className="font-medium">Language: English ▾</span>
          </button>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((s) => {
              let dotCls = 'bg-white/30';
              if (s === step) dotCls = 'bg-white scale-125';
              else if (s < step) dotCls = 'bg-white/60';
              return (
                <button
                  key={s}
                  onClick={() => setStep(s)}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${dotCls}`}
                />
              );
            })}
          </div>
        </div>
        <span className="text-xs text-white/70">Step {step}/5</span>
      </div>

      <div className="px-4 py-6 max-w-lg mx-auto">

        {/* ── STEP 1 — You were protected ───────────────────────────── */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="bg-[#1e3a5f] rounded-2xl p-6 text-white text-center">
              <Shield className="w-12 h-12 text-blue-300 mx-auto mb-3" />
              <h1 className="text-2xl font-bold">You were just protected</h1>
              <p className="text-blue-200 text-sm mt-1">{retailer} · Just now</p>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
              <CheckCircle className="text-green-600 w-5 h-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-green-800">Your card was not charged</p>
                <p className="text-green-700 text-sm mt-1">
                  The store paused your purchase to keep your money safe. Nothing has been activated yet.
                </p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="text-amber-600 w-5 h-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-amber-800">Detected: {pc.label}</p>
                <p className="text-amber-700 text-sm mt-1">
                  Our system spotted signs of this type of scam.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-blue-100 shadow-sm">
              <p className="text-[#1e3a5f] leading-relaxed">
                This page will guide you through exactly what to do.{' '}
                <strong>Take a breath — you have not been scammed yet.</strong>
              </p>
            </div>

            <div className="bg-blue-50 rounded-xl px-4 py-3 text-center">
              <p className="text-[#1e3a5f] text-xs">
                This page expires in <span className="font-mono font-bold">{timerLabel}</span>
              </p>
            </div>
          </div>
        )}

        {/* ── STEP 2 — How this scam works ──────────────────────────── */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#1e3a5f]">How this scam works</h2>
            <p className="text-[#1e3a5f]/70 text-sm">The person on the phone probably said something like this:</p>

            <div className="bg-red-50 border border-red-200 rounded-xl p-5">
              <p className="text-red-600 text-xs font-bold uppercase tracking-wide mb-2">What the scammer said</p>
              <p className="text-red-800 italic leading-relaxed text-sm">{pc.scammerScript}</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-blue-100 shadow-sm space-y-3">
              <h3 className="font-semibold text-[#1e3a5f]">How it actually works</h3>
              <p className="text-[#1e3a5f]/80 text-sm leading-relaxed">{pc.howItWorks}</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-blue-100 shadow-sm space-y-2">
              <h3 className="font-semibold text-[#1e3a5f]">How they create pressure</h3>
              <p className="text-[#1e3a5f]/80 text-sm leading-relaxed">{pc.urgencyTactic}</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="font-semibold text-[#1e3a5f] text-sm">Remember this rule:</p>
              <p className="text-[#1e3a5f]/80 text-sm mt-1 leading-relaxed">
                No government agency, tech company, or bank will <strong>ever</strong> ask you to pay using gift cards.
                Ever. This is always a scam.
              </p>
            </div>
          </div>
        )}

        {/* ── STEP 3 — What to do right now ─────────────────────────── */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#1e3a5f]">What to do right now</h2>
            <p className="text-[#1e3a5f]/70 text-sm">Follow these steps in order:</p>

            {[
              {
                n: 1,
                title: pc.hangUpStep,
                body: 'If the caller is still on the line, end the call now. Do not call them back — even if they threaten you.',
              },
              {
                n: 2,
                title: 'Call someone you trust',
                body: 'Call a family member or close friend and tell them what happened.',
              },
              {
                n: 3,
                title: pc.reportLabel,
                body: (
                  <>
                    File a report at{' '}
                    <a
                      href={pc.reportLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1e3a5f] font-semibold underline"
                    >
                      {pc.reportLink.replace('https://', '').replace('http://', '')}
                    </a>{' '}
                    — it takes 5 minutes and helps protect others.
                  </>
                ),
              },
              {
                n: 4,
                title: 'Check your card status',
                body: 'The next page confirms your card has not been activated.',
              },
            ].map((item) => (
              <div key={item.n} className="bg-white rounded-xl p-5 border border-blue-100 shadow-sm flex gap-4">
                <div className="w-8 h-8 rounded-full bg-[#1e3a5f] text-white font-bold text-sm flex items-center justify-center flex-shrink-0">
                  {item.n}
                </div>
                <div>
                  <p className="font-semibold text-[#1e3a5f]">{item.title}</p>
                  <p className="text-[#1e3a5f]/70 text-sm mt-1 leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── STEP 4 — Card status + pattern tabs ───────────────────── */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#1e3a5f]">Card status</h2>
            <p className="text-[#1e3a5f]/70 text-sm">Here is the current status of your card:</p>

            <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
              {[
                { label: 'Card activated' },
                { label: 'Balance loaded' },
                { label: 'Numbers shared' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-5 py-4 border-b last:border-0 border-blue-50"
                >
                  <span className="text-[#1e3a5f] font-medium">{item.label}</span>
                  <span className="flex items-center gap-1.5 text-green-600 font-semibold text-sm">
                    <CheckCircle className="w-4 h-4" /> No — safe
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <a
                href={pc.reportLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3 bg-[#1e3a5f] hover:bg-[#162d4a] text-white rounded-xl font-medium transition-colors"
              >
                {pc.reportLabel} <ExternalLink className="w-4 h-4" />
              </a>
              <a
                href="tel:18773824357"
                className="flex items-center justify-center gap-2 w-full py-3 bg-white border border-blue-200 hover:bg-blue-50 text-[#1e3a5f] rounded-xl font-medium transition-colors"
              >
                <Phone className="w-4 h-4" /> Call National Scam Helpline: 1-877-382-4357
              </a>
              <button
                onClick={downloadSummary}
                className="w-full py-3 bg-white border border-blue-200 hover:bg-blue-50 text-[#1e3a5f] rounded-xl font-medium transition-colors"
              >
                Download incident summary
              </button>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold text-[#1e3a5f] uppercase tracking-wide mb-3">Scam type details</p>
              <PatternTabs patternKey={patternKey} />
            </div>
          </div>
        )}

        {/* ── STEP 5 — You are safe ──────────────────────────────────── */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="bg-[#1e3a5f] rounded-2xl p-6 text-white text-center">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
              <h2 className="text-2xl font-bold">You are safe</h2>
              <p className="text-blue-200 mt-1">No money was lost today</p>
            </div>

            <p className="text-[#1e3a5f]/70 text-sm text-center">
              Here are resources if you need more help:
            </p>

            {[
              {
                title: pc.reportLabel,
                sub: pc.reportLink.replace('https://', '').replace('http://', ''),
                href: pc.reportLink,
              },
              {
                title: 'National Elder Fraud Hotline',
                sub: '1-833-FRAUD-11 · Mon–Fri 10am–6pm ET',
                href: 'tel:18333728311',
              },
              {
                title: 'AARP Fraud Watch Network',
                sub: '1-877-908-3360 · Free helpline, any age',
                href: 'tel:18779083360',
              },
              {
                title: 'FBI Internet Crime Complaint Center',
                sub: 'ic3.gov',
                href: 'https://ic3.gov',
              },
            ].map((r) => (
              <a
                key={r.title}
                href={r.href}
                target={r.href.startsWith('http') ? '_blank' : undefined}
                rel={r.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="flex items-center justify-between bg-white rounded-xl p-4 border border-blue-100 shadow-sm hover:shadow-md transition-shadow"
              >
                <div>
                  <p className="font-semibold text-[#1e3a5f] text-sm">{r.title}</p>
                  <p className="text-blue-500 text-xs mt-0.5">{r.sub}</p>
                </div>
                <ExternalLink className="w-4 h-4 text-[#1e3a5f]/40" />
              </a>
            ))}

            <p className="text-center text-xs text-[#1e3a5f]/40 pt-4">
              This page is provided by BHN via ScamShield 2.0. Session expires in {timerLabel}.
            </p>

            {/* Return to Cashier — shown at step 5 so customer hands device back */}
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
              <p className="text-[#1e3a5f] font-medium text-sm mb-3">
                Please return this device to the cashier to complete your transaction
              </p>
              <a
                href={clerkUrl}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1e3a5f] hover:bg-[#162d4a] text-white rounded-xl font-medium text-sm transition-colors"
              >
                Return to Cashier Terminal <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}

        {/* ── Navigation ────────────────────────────────────────────── */}
        <div className="flex items-center justify-between mt-8 gap-3">
          {step > 1 ? (
            <button
              onClick={() => setStep((s) => s - 1)}
              className="flex items-center gap-1.5 px-5 py-3 bg-white border border-blue-200 rounded-xl text-[#1e3a5f] font-medium hover:bg-blue-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <div />
          )}
          {step < 5 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="flex items-center gap-1.5 px-6 py-3 bg-[#1e3a5f] hover:bg-[#162d4a] text-white rounded-xl font-medium transition-colors ml-auto"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <a
              href={clerkUrl}
              className="flex items-center gap-1.5 px-6 py-3 bg-[#1e3a5f] hover:bg-[#162d4a] text-white rounded-xl font-medium transition-colors ml-auto"
            >
              Done <ChevronRight className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page entry point ──────────────────────────────────────────────────────

export default function PortalPage({ params }: Readonly<{ params: Promise<{ sessionId: string }> }>) {
  const { sessionId } = use(params);
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-[#1e3a5f] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-[#1e3a5f]">Loading your protection page…</p>
          </div>
        </div>
      }
    >
      <PortalContent sessionId={sessionId} />
    </Suspense>
  );
}
