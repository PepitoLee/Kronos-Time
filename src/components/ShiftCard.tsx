import type { Shift } from '../types';

interface ShiftCardProps {
  shift: Shift;
  selected: boolean;
  onSelect: () => void;
}

export function ShiftCard({ shift, selected, onSelect }: ShiftCardProps) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left rounded-xl border-2 p-3 transition-all ${
        selected
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-slate-700/50 bg-slate-900/50 active:bg-slate-800/50'
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: shift.color }}
        />
        <span className="text-sm font-semibold text-white truncate">
          {shift.name}
        </span>
        {selected && (
          <span className="ml-auto text-blue-400 text-xs font-bold">✓</span>
        )}
      </div>

      <div className="space-y-0.5">
        {shift.events.map((ev, i) => (
          <div key={i} className="flex items-center gap-2 text-[11px]">
            <span className="text-slate-500 font-mono w-10">{ev.time}</span>
            <span className="text-slate-400">{ev.label}</span>
          </div>
        ))}
      </div>
    </button>
  );
}
