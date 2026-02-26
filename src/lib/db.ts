import Dexie, { type Table } from 'dexie';
import type { Worker, AttendanceRecord, Shift } from '../types';
import { DEFAULT_SHIFTS } from './shifts';

class KronosTimeDB extends Dexie {
  workers!: Table<Worker>;
  attendance!: Table<AttendanceRecord>;
  shifts!: Table<Shift>;

  constructor() {
    super('kronosTimeDB');

    this.version(1).stores({
      workers: '++id, dni, name, lastName',
      attendance: '++id, workerId, type, timestamp',
    });

    this.version(2).stores({
      workers: '++id, dni, name, lastName, shiftId',
      attendance: '++id, workerId, type, timestamp',
      shifts: '++id, name, isDefault',
    }).upgrade(async (tx) => {
      // Seed default shifts
      const shiftsTable = tx.table('shifts');
      const existingShifts = await shiftsTable.count();
      if (existingShifts === 0) {
        for (const shift of DEFAULT_SHIFTS) {
          await shiftsTable.add(shift);
        }
      }
      // Set default shiftId for existing workers
      const workersTable = tx.table('workers');
      const firstShift = await shiftsTable.toCollection().first();
      if (firstShift) {
        await workersTable.toCollection().modify((worker: Worker) => {
          if (!worker.shiftId) {
            worker.shiftId = firstShift.id!;
          }
        });
      }
    });
  }
}

export const db = new KronosTimeDB();

export async function ensureDefaultShifts(): Promise<void> {
  const count = await db.shifts.count();
  if (count === 0) {
    for (const shift of DEFAULT_SHIFTS) {
      await db.shifts.add(shift as Shift);
    }
  }
}
