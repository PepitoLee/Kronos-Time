// ── Attendance Event Types ──
export type AttendanceType =
  | 'entry'
  | 'break_start'
  | 'break_end'
  | 'lunch_start'
  | 'lunch_end'
  | 'partial_exit'
  | 'reentry'
  | 'exit';

export type PunctualityStatus = 'early' | 'on-time' | 'late';

// ── Shift System ──
export interface ScheduleEvent {
  time: string; // "08:00" HH:mm
  type: AttendanceType;
  label: string; // "Entrada", "Inicio Break", etc.
}

export interface Shift {
  id?: number;
  name: string;
  color: string;
  events: ScheduleEvent[];
  isDefault: boolean;
}

// ── Worker ──
export interface Worker {
  id?: number;
  name: string;
  lastName: string;
  dni: string;
  faceDescriptor: number[];
  photo: string;
  shiftId: number;
  createdAt: Date;
}

// ── Attendance Record ──
export interface AttendanceRecord {
  id?: number;
  workerId: number;
  workerName: string;
  workerLastName: string;
  workerDni: string;
  type: AttendanceType;
  label: string;
  expectedTime: string;
  status: PunctualityStatus;
  minutesDiff: number;
  timestamp: Date;
}

// ── Display Config ──
export const TYPE_LABELS: Record<AttendanceType, string> = {
  entry: 'ENTRADA',
  break_start: 'INICIO BREAK',
  break_end: 'FIN BREAK',
  lunch_start: 'INICIO ALMUERZO',
  lunch_end: 'FIN ALMUERZO',
  partial_exit: 'SALIDA PARCIAL',
  reentry: 'RE-INGRESO',
  exit: 'SALIDA',
};

export const TYPE_ICONS: Record<AttendanceType, string> = {
  entry: '\u2705',
  break_start: '\u2615',
  break_end: '\uD83D\uDCAA',
  lunch_start: '\uD83C\uDF7D\uFE0F',
  lunch_end: '\uD83D\uDE80',
  partial_exit: '\uD83D\uDEAA',
  reentry: '\uD83D\uDD04',
  exit: '\uD83D\uDC4B',
};

export const TYPE_COLORS: Record<AttendanceType, string> = {
  entry: 'text-emerald-400',
  break_start: 'text-amber-400',
  break_end: 'text-amber-400',
  lunch_start: 'text-orange-400',
  lunch_end: 'text-orange-400',
  partial_exit: 'text-violet-400',
  reentry: 'text-violet-400',
  exit: 'text-rose-400',
};

export const TYPE_BG: Record<AttendanceType, string> = {
  entry: 'bg-emerald-500/15 border-emerald-500/40',
  break_start: 'bg-amber-500/15 border-amber-500/40',
  break_end: 'bg-amber-500/15 border-amber-500/40',
  lunch_start: 'bg-orange-500/15 border-orange-500/40',
  lunch_end: 'bg-orange-500/15 border-orange-500/40',
  partial_exit: 'bg-violet-500/15 border-violet-500/40',
  reentry: 'bg-violet-500/15 border-violet-500/40',
  exit: 'bg-rose-500/15 border-rose-500/40',
};

export const STATUS_CONFIG: Record<PunctualityStatus, { label: string; color: string; bg: string }> = {
  early: { label: 'TEMPRANO', color: 'text-sky-400', bg: 'bg-sky-500/20' },
  'on-time': { label: 'PUNTUAL', color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  late: { label: 'TARDE', color: 'text-rose-400', bg: 'bg-rose-500/20' },
};
