'use client';
import { useEffect, useState } from 'react';

interface TimerRingProps {
  totalSeconds: number;
  onComplete?: () => void;
}

export default function TimerRing({ totalSeconds, onComplete }: Readonly<TimerRingProps>) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const progress = remaining / totalSeconds;
  const dashOffset = circumference * (1 - progress);

  useEffect(() => {
    setRemaining(totalSeconds);
  }, [totalSeconds]);

  useEffect(() => {
    if (remaining <= 0) {
      onComplete?.();
      return;
    }
    const id = setInterval(() => setRemaining((r) => r - 1), 1000);
    return () => clearInterval(id);
  }, [remaining, onComplete]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const label = `${minutes}:${String(seconds).padStart(2, '0')}`;
  const pct = Math.round(progress * 100);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-44 h-44">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
          {/* Track */}
          <circle
            cx="80" cy="80" r={radius}
            fill="none"
            stroke="#1e3a5f"
            strokeWidth="10"
          />
          {/* Animated arc */}
          <circle
            cx="80" cy="80" r={radius}
            fill="none"
            stroke="#14b8a6"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.9s linear' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-mono font-bold text-teal-300">{label}</span>
          <span className="text-xs text-slate-400 mt-1">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
