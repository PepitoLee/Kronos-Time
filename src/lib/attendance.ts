import { db } from './db';
import type { AttendanceRecord, Worker, Shift, ScheduleEvent, PunctualityStatus } from '../types';

const TOLERANCE_MINUTES = 10;

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function nowMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function getMinutesDiff(expectedTime: string): number {
  const expected = timeToMinutes(expectedTime);
  const current = nowMinutes();

  let diff = current - expected;
  if (diff > 720) diff -= 1440;
  if (diff < -720) diff += 1440;

  return diff;
}

function getStatus(minutesDiff: number): PunctualityStatus {
  if (minutesDiff < -TOLERANCE_MINUTES) return 'early';
  if (minutesDiff > TOLERANCE_MINUTES) return 'late';
  return 'on-time';
}

// ── Determine the "work day" window for a shift ──
// For overnight shifts (e.g., 22:00-06:00), the work day starts at shift start
// on the previous calendar day if we're currently before the shift's midpoint.
function getWorkDayWindow(shift: Shift): { start: Date; end: Date } {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const firstEventMinutes = timeToMinutes(shift.events[0].time);
  const lastEventMinutes = timeToMinutes(shift.events[shift.events.length - 1].time);

  const isOvernightShift = firstEventMinutes > lastEventMinutes;

  if (isOvernightShift) {
    // If current time is in the "morning" portion of an overnight shift
    // (i.e., before the last event), the shift started yesterday
    if (currentMinutes < firstEventMinutes && currentMinutes <= lastEventMinutes + 120) {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(firstEventMinutes >= 720 ? Math.floor(firstEventMinutes / 60) - 2 : 0, 0, 0, 0);

      const end = new Date(now);
      end.setHours(23, 59, 59, 999);

      return { start: yesterday, end };
    }
  }

  // Normal case: work day = today midnight to tomorrow midnight
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
}

// ── Core: Determine next event for a worker ──
export function getNextEvent(
  shift: Shift,
  todayRecords: AttendanceRecord[],
): { event: ScheduleEvent; index: number; status: PunctualityStatus; minutesDiff: number } | null {
  const recordedCount = todayRecords.length;

  if (recordedCount >= shift.events.length) return null;

  const nextEvent = shift.events[recordedCount];
  const minutesDiff = getMinutesDiff(nextEvent.time);
  const status = getStatus(minutesDiff);

  return { event: nextEvent, index: recordedCount, status, minutesDiff };
}

// ── Get records for a worker's current work day (handles overnight shifts) ──
export async function getTodayRecordsForWorker(
  workerId: number,
  shift?: Shift | null,
): Promise<AttendanceRecord[]> {
  let start: Date;
  let end: Date;

  if (shift) {
    const window = getWorkDayWindow(shift);
    start = window.start;
    end = window.end;
  } else {
    start = new Date();
    start.setHours(0, 0, 0, 0);
    end = new Date(start);
    end.setDate(end.getDate() + 1);
  }

  const all = await db.attendance
    .where('workerId')
    .equals(workerId)
    .toArray();

  return all
    .filter((r) => {
      const ts = new Date(r.timestamp);
      return ts >= start && ts < end;
    })
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

// ── Register attendance ──
export async function registerAttendance(
  worker: Worker,
  event: ScheduleEvent,
  status: PunctualityStatus,
  minutesDiff: number,
): Promise<AttendanceRecord> {
  const record: AttendanceRecord = {
    workerId: worker.id!,
    workerName: worker.name,
    workerLastName: worker.lastName,
    workerDni: worker.dni,
    type: event.type,
    label: event.label,
    expectedTime: event.time,
    status,
    minutesDiff,
    timestamp: new Date(),
  };

  const id = await db.attendance.add(record);
  return { ...record, id: id as number };
}

// ── Get all today's records (optimized with timestamp index) ──
export async function getTodayAttendance(): Promise<AttendanceRecord[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const all = await db.attendance
    .where('timestamp')
    .between(today, tomorrow, true, false)
    .toArray();

  return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

// ── Get worker's shift ──
export async function getWorkerShift(worker: Worker): Promise<Shift | null> {
  if (!worker.shiftId) return null;
  return (await db.shifts.get(worker.shiftId)) || null;
}

// ── Format minutes diff for display ──
export function formatDiff(minutesDiff: number): string {
  const abs = Math.abs(Math.round(minutesDiff));
  if (abs <= 1) return 'Puntual';
  if (minutesDiff < 0) return `${abs} min temprano`;
  return `${abs} min tarde`;
}
