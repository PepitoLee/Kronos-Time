import { useEffect, useRef, useState } from 'react';
import type { AttendanceRecord } from '../types';
import { TYPE_ICONS, TYPE_COLORS, TYPE_BG, STATUS_CONFIG } from '../types';
import { formatDiff } from '../lib/attendance';

interface AttendanceAlertProps {
  record: AttendanceRecord | null;
  photo?: string;
  shiftName?: string;
  onDismiss: () => void;
}

export function AttendanceAlert({ record, photo, shiftName, onDismiss }: AttendanceAlertProps) {
  const [visible, setVisible] = useState(false);
  const innerTimerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (record) {
      setVisible(true);
      const outer = setTimeout(() => {
        setVisible(false);
        innerTimerRef.current = setTimeout(onDismiss, 400);
      }, 4500);
      return () => {
        clearTimeout(outer);
        clearTimeout(innerTimerRef.current);
      };
    }
  }, [record, onDismiss]);

  if (!record) return null;

  const timeStr = new Date(record.timestamp).toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const statusCfg = STATUS_CONFIG[record.status];
  const icon = TYPE_ICONS[record.type];
  const diffText = formatDiff(record.minutesDiff);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-400 ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className={`${TYPE_BG[record.type]} border-2 rounded-3xl p-7 sm:p-9 max-w-sm w-full mx-5 text-center transform transition-all duration-400 ${
          visible ? 'scale-100 translate-y-0' : 'scale-90 translate-y-4'
        }`}
      >
        <div className="text-5xl mb-2">{icon}</div>

        <h2 className="text-lg font-bold text-white tracking-wide mb-1">
          ASISTENCIA REGISTRADA
        </h2>

        {/* Status badge */}
        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusCfg.bg} ${statusCfg.color} mb-3`}>
          <span>{statusCfg.label}</span>
          <span className="opacity-70">({diffText})</span>
        </div>

        {photo && (
          <img
            src={photo}
            alt="Trabajador"
            className="w-18 h-18 rounded-full mx-auto mb-3 object-cover border-4 border-white/20"
            style={{ width: 72, height: 72 }}
          />
        )}

        <p className="text-2xl font-bold text-white">
          {record.workerName} {record.workerLastName}
        </p>

        <p className="text-slate-400 text-sm">DNI: {record.workerDni}</p>

        {shiftName && (
          <p className="text-slate-500 text-xs mt-1">{shiftName}</p>
        )}

        <p className="text-3xl font-mono font-bold text-white mt-3">{timeStr}</p>

        <p className={`text-base font-semibold mt-1 ${TYPE_COLORS[record.type]}`}>
          {record.label}
        </p>

        <p className="text-slate-500 text-xs mt-2">
          Esperado: {record.expectedTime}
        </p>
      </div>
    </div>
  );
}
