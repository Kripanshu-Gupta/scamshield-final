interface MetricCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: 'teal' | 'amber' | 'red' | 'purple' | 'blue';
}

const accentMap: Record<string, string> = {
  teal: 'border-teal-500 text-teal-400',
  amber: 'border-amber-500 text-amber-400',
  red: 'border-red-500 text-red-400',
  purple: 'border-purple-500 text-purple-400',
  blue: 'border-blue-500 text-blue-400',
};

export default function MetricCard({ label, value, sub, accent = 'teal' }: Readonly<MetricCardProps>) {
  const colors = accentMap[accent] ?? accentMap.teal;
  return (
    <div className={`bg-white rounded-xl border-t-4 shadow p-5 flex flex-col gap-1 ${colors}`}>
      <p className="text-sm text-slate-500 font-medium uppercase tracking-wide">{label}</p>
      <p className={`text-3xl font-bold ${colors.split(' ')[1]}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}
