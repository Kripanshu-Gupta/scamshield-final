import { ChevronRight } from 'lucide-react';

/**
 * ClerkScript — a single script step card used on the /clerk page.
 * Renders a bordered card with step number, title, script text, note, and action slot.
 */
interface ClerkScriptProps {
  step: number;
  title: string;
  script?: string;
  note?: string;
  accentColor?: 'teal' | 'amber' | 'red' | 'green';
  children: React.ReactNode;
}

const borderMap: Record<string, string> = {
  teal: 'border-teal-700',
  amber: 'border-amber-700',
  red: 'border-red-700',
  green: 'border-green-700',
};
const labelMap: Record<string, string> = {
  teal: 'text-teal-400',
  amber: 'text-amber-400',
  red: 'text-red-400',
  green: 'text-green-400',
};

export default function ClerkScript({
  step,
  title,
  script,
  note,
  accentColor = 'teal',
  children,
}: Readonly<ClerkScriptProps>) {
  const border = borderMap[accentColor] ?? borderMap.teal;
  const lbl = labelMap[accentColor] ?? labelMap.teal;

  return (
    <div className={`bg-[#1a1f2e] rounded-xl p-6 border-l-4 ${border} border border-[#2d3748] shadow`}>
      <div className="flex items-center gap-2 mb-1">
        <span className={`text-xs font-bold uppercase tracking-widest ${lbl}`}>Step {step}</span>
        <ChevronRight className="w-3 h-3 text-slate-600" />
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
