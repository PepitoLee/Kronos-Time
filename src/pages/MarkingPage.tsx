import { useState, useCallback, useRef, useEffect } from 'react';
import { CameraFeed, type CameraFeedRef } from '../components/CameraFeed';
import { Clock } from '../components/Clock';
import { AttendanceAlert } from '../components/AttendanceAlert';
import { detectFace, findMatchingWorker, isModelsLoaded } from '../lib/face-service';
import {
  getNextEvent,
  getTodayRecordsForWorker,
  registerAttendance,
  getTodayAttendance,
  getWorkerShift,
} from '../lib/attendance';
import { db } from '../lib/db';
import type { AttendanceRecord, Worker } from '../types';
import { TYPE_COLORS, STATUS_CONFIG } from '../types';

type ScanStatus = 'idle' | 'scanning' | 'recognized' | 'unknown' | 'cooldown' | 'no-workers' | 'day-complete';

const STATUS_MSG: Record<ScanStatus, { text: string; cls: string }> = {
  idle: { text: 'Posicionese frente a la camara', cls: 'text-slate-400' },
  scanning: { text: 'Reconociendo rostro...', cls: 'text-blue-400 animate-pulse' },
  recognized: { text: 'Registrado!', cls: 'text-emerald-400' },
  unknown: { text: 'Rostro no reconocido', cls: 'text-amber-400' },
  cooldown: { text: 'Ya registrado recientemente', cls: 'text-slate-500' },
  'no-workers': { text: 'Registre trabajadores primero', cls: 'text-slate-500' },
  'day-complete': { text: 'Jornada completada', cls: 'text-slate-500' },
};

const COOLDOWN_MS = 3 * 60 * 1000;

export function MarkingPage() {
  const cameraRef = useRef<CameraFeedRef>(null);
  const [scanning, setScanning] = useState(true);
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [currentRecord, setCurrentRecord] = useState<AttendanceRecord | null>(null);
  const [currentPhoto, setCurrentPhoto] = useState<string | undefined>();
  const [currentShiftName, setCurrentShiftName] = useState<string | undefined>();
  const [todayRecords, setTodayRecords] = useState<AttendanceRecord[]>([]);
  const cooldownRef = useRef<Set<number>>(new Set());
  const processingRef = useRef(false);
  // Cache workers to avoid DB read on every frame
  const workersRef = useRef<Worker[]>([]);
  const workersCacheTimeRef = useRef(0);

  useEffect(() => {
    loadTodayRecords();
    const interval = setInterval(loadTodayRecords, 10000);
    return () => clearInterval(interval);
  }, []);

  // Refresh workers cache every 30 seconds
  async function getWorkers() {
    const now = Date.now();
    if (now - workersCacheTimeRef.current > 30000 || workersRef.current.length === 0) {
      workersRef.current = await db.workers.toArray();
      workersCacheTimeRef.current = now;
    }
    return workersRef.current;
  }

  async function loadTodayRecords() {
    const records = await getTodayAttendance();
    setTodayRecords(records);
  }

  const handleFrame = useCallback(
    async (video: HTMLVideoElement) => {
      if (!isModelsLoaded() || !scanning || processingRef.current) return;
      processingRef.current = true;

      try {
        const detection = await detectFace(video);
        if (!detection) { setStatus('idle'); return; }

        setStatus('scanning');

        const workers = await getWorkers();
        if (workers.length === 0) { setStatus('no-workers'); return; }

        const match = findMatchingWorker(detection.descriptor, workers);
        if (!match) { setStatus('unknown'); return; }

        if (cooldownRef.current.has(match.worker.id!)) { setStatus('cooldown'); return; }

        const shift = await getWorkerShift(match.worker);
        if (!shift) { setStatus('no-workers'); return; }

        const workerRecords = await getTodayRecordsForWorker(match.worker.id!, shift);
        const next = getNextEvent(shift, workerRecords);

        if (!next) { setStatus('day-complete'); return; }

        // Add cooldown BEFORE writing to DB to prevent race condition
        cooldownRef.current.add(match.worker.id!);
        setTimeout(() => cooldownRef.current.delete(match.worker.id!), COOLDOWN_MS);

        const record = await registerAttendance(
          match.worker,
          next.event,
          next.status,
          next.minutesDiff,
        );

        // Stop scanning — don't release processingRef until alert dismisses
        setScanning(false);
        setCurrentRecord(record);
        setCurrentPhoto(match.worker.photo);
        setCurrentShiftName(shift.name);
        setStatus('recognized');

        await loadTodayRecords();

        // Keep processingRef locked — released in handleAlertDismiss
        return;
      } catch (err) {
        console.error('Detection error:', err);
      }
      // Only release lock if we didn't successfully register
      processingRef.current = false;
    },
    [scanning],
  );

  const handleAlertDismiss = useCallback(() => {
    setCurrentRecord(null);
    setCurrentPhoto(undefined);
    setCurrentShiftName(undefined);
    setScanning(true);
    setStatus('idle');
    processingRef.current = false; // Release lock after alert dismisses
  }, []);

  const current = STATUS_MSG[status];

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3">
        <Clock />
      </div>

      <div className="flex-1 px-4 pb-2 min-h-0">
        <div className="relative h-full max-w-xl mx-auto">
          <CameraFeed
            ref={cameraRef}
            onFrame={handleFrame}
            frameInterval={800}
            active={scanning}
          />
          {status === 'scanning' && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-blue-600/90 backdrop-blur px-4 py-1.5 rounded-full">
              <span className="text-white text-sm font-medium animate-pulse">Reconociendo...</span>
            </div>
          )}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-sm px-5 py-2 rounded-full">
            <span className={`text-sm font-medium ${current.cls}`}>{current.text}</span>
          </div>
        </div>
      </div>

      {/* Today's records */}
      <div className="px-4 pb-3">
        <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-3 max-h-36 overflow-y-auto">
          <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Hoy ({todayRecords.length})
          </h3>
          {todayRecords.length === 0 ? (
            <p className="text-slate-600 text-xs text-center py-1">Sin marcaciones hoy</p>
          ) : (
            <div className="space-y-1.5">
              {todayRecords.slice(0, 8).map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs">
                  <span className="text-white font-medium truncate mr-2">
                    {r.workerName} {r.workerLastName}
                  </span>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`font-medium ${TYPE_COLORS[r.type]}`}>
                      {r.label}
                    </span>
                    <span className={`text-[10px] font-bold ${STATUS_CONFIG[r.status].color}`}>
                      {STATUS_CONFIG[r.status].label}
                    </span>
                    <span className="text-slate-500 font-mono text-[11px]">
                      {new Date(r.timestamp).toLocaleTimeString('es-PE', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AttendanceAlert
        record={currentRecord}
        photo={currentPhoto}
        shiftName={currentShiftName}
        onDismiss={handleAlertDismiss}
      />
    </div>
  );
}
