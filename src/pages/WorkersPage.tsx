import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import type { Worker, Shift } from '../types';

export function WorkersPage() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [shifts, setShifts] = useState<Map<number, Shift>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [allWorkers, allShifts] = await Promise.all([
      db.workers.toArray(),
      db.shifts.toArray(),
    ]);

    const shiftMap = new Map<number, Shift>();
    for (const s of allShifts) {
      if (s.id) shiftMap.set(s.id, s);
    }

    setShifts(shiftMap);
    setWorkers(allWorkers.sort((a, b) => a.lastName.localeCompare(b.lastName)));
    setLoading(false);
  }

  async function handleDelete(worker: Worker) {
    if (!confirm(`Eliminar a ${worker.name} ${worker.lastName}?`)) return;
    await db.workers.delete(worker.id!);
    await db.attendance.where('workerId').equals(worker.id!).delete();
    await loadData();
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-white">
          Trabajadores ({workers.length})
        </h1>
      </div>

      {workers.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">👥</div>
          <p className="text-slate-400">No hay trabajadores registrados</p>
          <p className="text-slate-600 text-sm mt-1">
            Ve a &quot;Registrar&quot; para agregar trabajadores
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {workers.map((worker) => {
            const shift = shifts.get(worker.shiftId);
            return (
              <div
                key={worker.id}
                className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-3.5 flex items-start gap-3"
              >
                <img
                  src={worker.photo}
                  alt={worker.name}
                  className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-sm truncate">
                    {worker.name} {worker.lastName}
                  </p>
                  <p className="text-slate-400 text-xs">DNI: {worker.dni}</p>
                  {shift && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: shift.color }}
                      />
                      <span className="text-slate-500 text-[11px] truncate">
                        {shift.name}
                      </span>
                    </div>
                  )}
                  <p className="text-slate-600 text-[11px] mt-0.5">
                    Reg: {new Date(worker.createdAt).toLocaleDateString('es-PE')}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(worker)}
                  className="text-slate-600 hover:text-red-400 active:text-red-300 transition-colors p-1 text-sm"
                  title="Eliminar"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
