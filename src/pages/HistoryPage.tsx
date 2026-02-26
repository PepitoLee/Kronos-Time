import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import type { AttendanceRecord } from '../types';
import { TYPE_COLORS, STATUS_CONFIG } from '../types';
import { formatDiff } from '../lib/attendance';

export function HistoryPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecords();
  }, [selectedDate]);

  async function loadRecords() {
    setLoading(true);
    const date = new Date(selectedDate + 'T00:00:00');
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);

    const all = await db.attendance.toArray();
    const filtered = all
      .filter((r) => {
        const ts = new Date(r.timestamp);
        return ts >= date && ts < nextDay;
      })
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
    setRecords(filtered);
    setLoading(false);
  }

  const uniqueWorkers = new Set(records.map((r) => r.workerId)).size;
  const onTimeCount = records.filter((r) => r.status === 'on-time').length;
  const lateCount = records.filter((r) => r.status === 'late').length;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="flex items-center justify-between mb-5 gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-white">Historial</h1>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-blue-500"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin w-7 h-7 border-3 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : records.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">📋</div>
          <p className="text-slate-400">Sin registros para esta fecha</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-4 gap-2">
            <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-white">{uniqueWorkers}</p>
              <p className="text-slate-500 text-[11px]">Trabajadores</p>
            </div>
            <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-white">{records.length}</p>
              <p className="text-slate-500 text-[11px]">Marcaciones</p>
            </div>
            <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-emerald-400">{onTimeCount}</p>
              <p className="text-slate-500 text-[11px]">Puntuales</p>
            </div>
            <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-rose-400">{lateCount}</p>
              <p className="text-slate-500 text-[11px]">Tardanzas</p>
            </div>
          </div>

          {/* Records */}
          <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl overflow-hidden">
            <div className="divide-y divide-slate-800/50">
              {records.map((r) => {
                const statusCfg = STATUS_CONFIG[r.status];
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between px-4 py-3 hover:bg-slate-800/20"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-white text-sm font-medium truncate">
                        {r.workerName} {r.workerLastName}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-slate-500 text-xs">DNI: {r.workerDni}</span>
                        <span className={`text-[10px] font-bold ${statusCfg.color}`}>
                          {statusCfg.label}
                        </span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <p className={`text-sm font-medium ${TYPE_COLORS[r.type]}`}>
                        {r.label}
                      </p>
                      <div className="flex items-center justify-end gap-1.5 mt-0.5">
                        <span className="text-slate-600 text-[10px]">
                          {formatDiff(r.minutesDiff)}
                        </span>
                        <span className="text-slate-500 font-mono text-xs">
                          {new Date(r.timestamp).toLocaleTimeString('es-PE', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            hour12: true,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
