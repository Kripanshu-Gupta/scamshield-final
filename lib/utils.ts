export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) {
    const remainMins = mins % 60;
    return remainMins > 0 ? `${hrs}h ${remainMins}m ago` : `${hrs}h ago`;
  }
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatDelay(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

export function patternLabel(pattern: string): string {
  const map: Record<string, string> = {
    IRS_IMPERSONATION: 'IRS / government payment scam',
    TECH_SUPPORT: 'Tech support phone scam',
    ROMANCE_SCAM: 'Online romance scam',
    LOTTERY_SCAM: 'Lottery or prize scam',
    NORMAL: 'Normal',
  };
  return map[pattern] ?? pattern;
}

export function riskBadge(level: string): string {
  if (level === 'HIGH') return 'bg-red-100 text-red-700';
  if (level === 'MEDIUM') return 'bg-amber-100 text-amber-700';
  return 'bg-green-100 text-green-700';
}

export function outcomeBadge(outcome: string): string {
  if (outcome === 'ABANDONED') return 'bg-green-100 text-green-700';
  if (outcome === 'OVERRIDE') return 'bg-red-100 text-red-700';
  if (outcome === 'ESCALATED') return 'bg-purple-100 text-purple-700';
  return 'bg-slate-100 text-slate-700';
}
