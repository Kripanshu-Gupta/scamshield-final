'use client';
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense } from 'react';
import { CheckCircle, Shield, LayoutDashboard } from 'lucide-react';

function SuccessScreen() {
  const params   = useSearchParams();
  const router   = useRouter();
  const name     = params.get('name')     ?? 'Cardholder';
  const amount   = params.get('amount')   ?? '0.00';
  const cardType = params.get('type')     ?? 'Gift Card';
  const ref      = params.get('ref')      ?? 'TXN-DEMO';
  const retailer = params.get('retailer') ?? 'Store';
  const last4    = params.get('last4')    ?? '****';

  const now = new Date().toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        {/* Receipt card */}
        <div className="bg-[#0d2d1a] border border-green-700 rounded-2xl overflow-hidden shadow-2xl">

          {/* Top stripe */}
          <div className="bg-green-700 px-6 py-5 flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-white flex-shrink-0" />
            <div>
              <p className="text-white font-bold text-xl">Payment Approved</p>
              <p className="text-green-200 text-sm">Transaction complete</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-3xl font-black text-white">${parseFloat(amount).toFixed(2)}</p>
            </div>
          </div>

          {/* Receipt body */}
          <div className="px-6 py-5 space-y-3 text-sm">
            <ReceiptRow label="Cardholder"  value={name} />
            <ReceiptRow label="Card"        value={`${cardType} ···· ${last4}`} />
            <ReceiptRow label="Retailer"    value={retailer} />
            <ReceiptRow label="Amount"      value={`$${parseFloat(amount).toFixed(2)}`} highlight />
            <ReceiptRow label="Reference"   value={ref} mono />
            <ReceiptRow label="Date / Time" value={now} />

            {/* Divider */}
            <div className="border-t border-green-900 my-2" />

            <div className="flex items-start gap-2 text-green-400 text-xs">
              <Shield className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p>ScamShield verified — no fraud indicators detected on this transaction.</p>
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 pb-6 flex flex-col gap-3">
            <button
              onClick={() => router.push('/')}
              className="w-full py-3 bg-green-700 hover:bg-green-600 text-white rounded-xl font-bold transition-colors"
            >
              Make Another Purchase
            </button>
            <a
              href="/dashboard"
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors text-center flex items-center justify-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              View Dashboard
            </a>
          </div>
        </div>

        <p className="text-center text-slate-600 text-xs mt-4">
          Powered by ScamShield 2.0 · Hawkathon 2026
        </p>
      </div>
    </div>
  );
}

function ReceiptRow({ label, value, highlight = false, mono = false }: Readonly<{
  label: string; value: string; highlight?: boolean; mono?: boolean;
}>) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-slate-400 flex-shrink-0">{label}</span>
      <span className={`text-right font-medium ${highlight ? 'text-green-300 font-bold' : 'text-white'} ${mono ? 'font-mono text-xs' : ''}`}>
        {value}
      </span>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <CheckCircle className="w-12 h-12 text-green-400 animate-pulse" />
      </div>
    }>
      <SuccessScreen />
    </Suspense>
  );
}
