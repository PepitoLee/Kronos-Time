import { useState, useEffect } from 'react';
import { db, ensureDefaultShifts } from '../lib/db';
import type { Shift, ScheduleEvent, AttendanceType } from '../types';
import { TYPE_LABELS } from '../types';

const EVENT_TYPE_OPTIONS: { value: AttendanceType; label: string }[] = [
  { value: 'entry', label: 'Entrada' },
  { value: 'break_start', label: 'Inicio Break' },
  { value: 'break_end', label: 'Fin Break' },
  { value: 'lunch_start', label: 'Inicio Almuerzo' },
  { value: 'lunch_end', label: 'Fin Almuerzo' },
  { value: 'partial_exit', label: 'Salida Parcial' },
  { value: 'reentry', label: 'Re-ingreso' },
  { value: 'exit', label: 'Salida' },
];

const PRESET_COLORS = [
  '#3b82f6', '#f59e0b', '#8b5cf6', '#6366f1',
  '#10b981', '#ec4899', '#ef4444', '#14b8a6',
  '#f97316', '#06b6d4',
];

type View = 'list' | 'form';

interface ShiftFormData {
  name: string;
  color: string;
  events: ScheduleEvent[];
}

const EMPTY_FORM: ShiftFormData = {
  name: '',
  color: '#3b82f6',
  events: [
    { time: '08:00', type: 'entry', label: 'Entrada' },
    { time: '17:00', type: 'exit', label: 'Salida' },
  ],
};

export function ShiftsPage() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [workerCounts, setWorkerCounts] = useState<Map<number, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('list');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ShiftFormData>({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadShifts();
  }, []);

  async function loadShifts() {
    await ensureDefaultShifts();
    const all = await db.shifts.toArray();
    setShifts(all);

    const workers = await db.workers.toArray();
    const counts = new Map<number, number>();
    for (const w of workers) {
      counts.set(w.shiftId, (counts.get(w.shiftId) || 0) + 1);
    }
    setWorkerCounts(counts);
    setLoading(false);
  }

  function handleNew() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      events: EMPTY_FORM.events.map((e) => ({ ...e })),
    });
    setError('');
    setView('form');
  }

  function handleEdit(shift: Shift) {
    setEditingId(shift.id!);
    setForm({
      name: shift.name,
      color: shift.color,
      events: shift.events.map((e) => ({ ...e })),
    });
    setError('');
    setView('form');
  }

  function handleDuplicate(shift: Shift) {
    setEditingId(null);
    setForm({
      name: `${shift.name} (copia)`,
      color: shift.color,
      events: shift.events.map((e) => ({ ...e })),
    });
    setError('');
    setView('form');
  }

  async function handleDelete(shift: Shift) {
    const count = workerCounts.get(shift.id!) || 0;
    if (count > 0) {
      alert(`No se puede eliminar. ${count} trabajador(es) usan este turno. Reasignelos primero.`);
      return;
    }
    if (!confirm(`Eliminar turno "${shift.name}"?`)) return;
    await db.shifts.delete(shift.id!);
    await loadShifts();
  }

  // ── Event management ──
  function addEvent() {
    setForm((prev) => ({
      ...prev,
      events: [
        ...prev.events,
        { time: '12:00', type: 'break_start', label: 'Inicio Break' },
      ],
    }));
  }

  function removeEvent(index: number) {
    setForm((prev) => ({
      ...prev,
      events: prev.events.filter((_, i) => i !== index),
    }));
  }

  function updateEvent(index: number, field: keyof ScheduleEvent, value: string) {
    setForm((prev) => {
      const events = prev.events.map((e, i) => {
        if (i !== index) return e;
        const updated = { ...e, [field]: value };
        // Auto-update label when type changes
        if (field === 'type') {
          const option = EVENT_TYPE_OPTIONS.find((o) => o.value === value);
          if (option) updated.label = option.label;
        }
        return updated;
      });
      return { ...prev, events };
    });
  }

  function moveEvent(index: number, direction: -1 | 1) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= form.events.length) return;
    setForm((prev) => {
      const events = [...prev.events];
      [events[index], events[newIndex]] = [events[newIndex], events[index]];
      return { ...prev, events };
    });
  }

  function sortEventsByTime() {
    setForm((prev) => ({
      ...prev,
      events: [...prev.events].sort((a, b) => a.time.localeCompare(b.time)),
    }));
  }

  // ── Save ──
  async function handleSave() {
    if (!form.name.trim()) {
      setError('Ingrese un nombre para el turno.');
      return;
    }
    if (form.events.length < 2) {
      setError('El turno debe tener al menos 2 eventos (entrada y salida).');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const shiftData: Omit<Shift, 'id'> = {
        name: form.name.trim(),
        color: form.color,
        events: form.events,
        isDefault: false,
      };

      if (editingId) {
        await db.shifts.update(editingId, shiftData);
      } else {
        await db.shifts.add(shiftData as Shift);
      }

      await loadShifts();
      setView('list');
    } catch (_err) {
      setError('Error al guardar el turno.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  // ── FORM VIEW ──
  if (view === 'form') {
    return (
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => setView('list')}
            className="text-slate-400 hover:text-white transition-colors text-sm"
          >
            ← Volver
          </button>
          <h1 className="text-xl font-bold text-white">
            {editingId ? 'Editar Turno' : 'Nuevo Turno'}
          </h1>
        </div>

        <div className="max-w-lg mx-auto space-y-5">
          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Nombre del turno
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Ej: Turno Mañana"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 text-sm"
            />
          </div>

          {/* Color */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">
              Color
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setForm((p) => ({ ...p, color: c }))}
                  className={`w-8 h-8 rounded-full transition-all ${
                    form.color === c
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950 scale-110'
                      : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Events */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-400">
                Eventos del turno ({form.events.length})
              </label>
              <div className="flex gap-2">
                <button
                  onClick={sortEventsByTime}
                  className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
                  title="Ordenar por hora"
                >
                  Ordenar
                </button>
                <button
                  onClick={addEvent}
                  className="text-[11px] text-blue-400 hover:text-blue-300 font-medium transition-colors"
                >
                  + Agregar evento
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {form.events.map((ev, i) => (
                <div
                  key={i}
                  className="bg-slate-900/80 border border-slate-800/60 rounded-lg p-3"
                >
                  <div className="flex items-start gap-2">
                    {/* Reorder */}
                    <div className="flex flex-col gap-0.5 pt-1">
                      <button
                        onClick={() => moveEvent(i, -1)}
                        disabled={i === 0}
                        className="text-slate-600 hover:text-slate-300 disabled:opacity-20 text-[10px] leading-none"
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => moveEvent(i, 1)}
                        disabled={i === form.events.length - 1}
                        className="text-slate-600 hover:text-slate-300 disabled:opacity-20 text-[10px] leading-none"
                      >
                        ▼
                      </button>
                    </div>

                    <div className="flex-1 grid grid-cols-[80px_1fr] gap-2">
                      {/* Time */}
                      <input
                        type="time"
                        value={ev.time}
                        onChange={(e) => updateEvent(i, 'time', e.target.value)}
                        className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-blue-500 font-mono"
                      />

                      {/* Type */}
                      <select
                        value={ev.type}
                        onChange={(e) => updateEvent(i, 'type', e.target.value)}
                        className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-blue-500"
                      >
                        {EVENT_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Custom label */}
                    <input
                      type="text"
                      value={ev.label}
                      onChange={(e) => updateEvent(i, 'label', e.target.value)}
                      placeholder="Etiqueta"
                      className="w-28 bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-slate-300 text-xs focus:outline-none focus:border-blue-500"
                    />

                    {/* Delete */}
                    <button
                      onClick={() => removeEvent(i)}
                      className="text-slate-600 hover:text-red-400 transition-colors p-1 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {form.events.length === 0 && (
              <p className="text-slate-600 text-xs text-center py-4">
                Agregue eventos al turno
              </p>
            )}
          </div>

          {/* Preview */}
          {form.events.length > 0 && (
            <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: form.color }}
                />
                <span className="text-sm font-semibold text-white">
                  {form.name || 'Sin nombre'}
                </span>
                <span className="text-slate-600 text-xs ml-auto">Vista previa</span>
              </div>
              <div className="space-y-1">
                {form.events.map((ev, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs">
                    <span className="text-slate-400 font-mono w-12">{ev.time}</span>
                    <span className="text-slate-300">{ev.label}</span>
                    <span className="text-slate-600 ml-auto">{TYPE_LABELS[ev.type]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {saving ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Crear Turno'}
          </button>
        </div>
      </div>
    );
  }

  // ── LIST VIEW ──
  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-white">
          Turnos ({shifts.length})
        </h1>
        <button
          onClick={handleNew}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Nuevo turno
        </button>
      </div>

      {shifts.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">🕐</div>
          <p className="text-slate-400">No hay turnos configurados</p>
          <p className="text-slate-600 text-sm mt-1">
            Cree un turno para asignar horarios a los trabajadores
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {shifts.map((shift) => {
            const count = workerCounts.get(shift.id!) || 0;
            return (
              <div
                key={shift.id}
                className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-4"
              >
                {/* Header */}
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: shift.color }}
                  />
                  <span className="text-sm font-bold text-white truncate flex-1">
                    {shift.name}
                  </span>
                  <span className="text-slate-600 text-[11px] flex-shrink-0">
                    {count} trabajador{count !== 1 ? 'es' : ''}
                  </span>
                </div>

                {/* Events timeline */}
                <div className="space-y-0.5 mb-3">
                  {shift.events.map((ev, i) => (
                    <div key={i} className="flex items-center gap-2 text-[11px]">
                      <span className="text-slate-500 font-mono w-10">{ev.time}</span>
                      <span className="text-slate-400">{ev.label}</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t border-slate-800/40">
                  <button
                    onClick={() => handleEdit(shift)}
                    className="flex-1 text-xs text-blue-400 hover:text-blue-300 font-medium py-1.5 rounded hover:bg-blue-500/10 transition-colors"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDuplicate(shift)}
                    className="flex-1 text-xs text-slate-400 hover:text-slate-300 font-medium py-1.5 rounded hover:bg-slate-500/10 transition-colors"
                  >
                    Duplicar
                  </button>
                  <button
                    onClick={() => handleDelete(shift)}
                    className="flex-1 text-xs text-slate-500 hover:text-red-400 font-medium py-1.5 rounded hover:bg-red-500/10 transition-colors"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
