'use client';
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense } from 'react';
import { CheckCircle, Shield, LayoutDashboard, Download, ArrowLeft } from 'lucide-react';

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
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        {/* Back link */}
        <button onClick={() => router.push('/')}
          className="flex items-center gap-1.5 text-[#1e3a5f]/50 hover:text-[#1e3a5f] text-sm mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to activation
        </button>

        {/* Receipt card */}
        <div className="bg-white rounded-2xl overflow-hidden shadow-xl border border-blue-100">

          {/* Top header */}
          <div className="bg-[#1e3a5f] px-6 py-6">
            <div className="flex items-center gap-4">
              <div className="bg-green-400 rounded-full p-2 flex-shrink-0">
                <CheckCircle className="w-7 h-7 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-white font-bold text-xl leading-tight">Payment Approved</p>
                <p className="text-blue-200 text-sm">Transaction complete · {now}</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-black text-white">${parseFloat(amount).toFixed(2)}</p>
                <p className="text-blue-200 text-xs">authorized</p>
              </div>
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

            <div className="border-t border-blue-50 my-2" />

            <div className="flex items-start gap-2 bg-green-50 rounded-lg p-3">
              <Shield className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-green-700 text-xs leading-relaxed">
                ScamShield verified — no fraud indicators detected on this transaction.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 pb-6 flex flex-col gap-3">
            <button onClick={() => router.push('/')}
              className="w-full py-3 bg-[#1e3a5f] hover:bg-[#162d4a] text-white rounded-xl font-bold transition-colors">
              Make Another Purchase
            </button>
            <a href="/dashboard"
              className="w-full py-3 bg-white border border-blue-200 hover:bg-blue-50 text-[#1e3a5f] rounded-xl font-medium transition-colors text-center flex items-center justify-center gap-2">
              <LayoutDashboard className="w-4 h-4" /> View Dashboard
            </a>
            <button
              onClick={() => {
                const text = `ScamShield 2.0 — Receipt\nRef: ${ref}\nAmount: $${parseFloat(amount).toFixed(2)}\nRetailer: ${retailer}\nDate: ${now}`;
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
                a.download = `receipt-${ref}.txt`;
                a.click();
              }}
              className="w-full py-2.5 bg-white border border-blue-100 hover:bg-blue-50 text-[#1e3a5f]/60 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" /> Download receipt
            </button>
          </div>
        </div>

        <p className="text-center text-[#1e3a5f]/30 text-xs mt-4">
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
    <div className="flex justify-between gap-2 items-center">
      <span className="text-[#1e3a5f]/50 flex-shrink-0">{label}</span>
      <span className={`font-medium text-right ${highlight ? 'text-[#1e3a5f] font-bold text-base' : 'text-[#1e3a5f]'} ${mono ? 'font-mono text-xs' : ''}`}>
        {value}
      </span>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#1e3a5f] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#1e3a5f]/60 text-sm">Loading receipt…</p>
        </div>
      </div>
    }>
      <SuccessScreen />
    </Suspense>
  );
}
