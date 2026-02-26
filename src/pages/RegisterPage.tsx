import { useState, useRef, useCallback, useEffect } from 'react';
import { CameraFeed, type CameraFeedRef } from '../components/CameraFeed';
import { ShiftCard } from '../components/ShiftCard';
import { captureDescriptor, isModelsLoaded, detectFace } from '../lib/face-service';
import { db, ensureDefaultShifts } from '../lib/db';
import type { Shift } from '../types';

type Status = 'form' | 'capturing' | 'captured' | 'saving' | 'saved' | 'error';

export function RegisterPage() {
  const cameraRef = useRef<CameraFeedRef>(null);
  const [name, setName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dni, setDni] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [descriptor, setDescriptor] = useState<number[] | null>(null);
  const [status, setStatus] = useState<Status>('form');
  const [errorMsg, setErrorMsg] = useState('');
  const [faceDetected, setFaceDetected] = useState(false);

  // Shift selection
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const [step, setStep] = useState<'data' | 'shift' | 'photo'>('data');

  useEffect(() => {
    loadShifts();
  }, []);

  async function loadShifts() {
    await ensureDefaultShifts();
    const all = await db.shifts.toArray();
    setShifts(all);
    if (all.length > 0 && !selectedShiftId) {
      setSelectedShiftId(all[0].id!);
    }
  }

  const handleCheckFace = useCallback(async (video: HTMLVideoElement) => {
    if (!isModelsLoaded()) return;
    const detection = await detectFace(video);
    setFaceDetected(!!detection);
  }, []);

  const handleCapture = useCallback(async () => {
    const video = cameraRef.current?.getVideo();
    if (!video) return;

    if (!isModelsLoaded()) {
      setErrorMsg('Modelos cargando. Espere...');
      setStatus('error');
      return;
    }

    setStatus('capturing');
    const result = await captureDescriptor(video);

    if (result) {
      setPhoto(result.photo);
      setDescriptor(result.descriptor);
      setStatus('captured');
    } else {
      setErrorMsg('No se detecto un rostro. Asegurese de buena iluminacion.');
      setStatus('error');
    }
  }, []);

  const handleSave = async () => {
    if (!descriptor || !photo || !selectedShiftId) return;

    setStatus('saving');
    try {
      const existing = await db.workers.where('dni').equals(dni.trim()).first();
      if (existing) {
        setErrorMsg('Ya existe un trabajador con ese DNI.');
        setStatus('error');
        return;
      }

      await db.workers.add({
        name: name.trim(),
        lastName: lastName.trim(),
        dni: dni.trim(),
        faceDescriptor: descriptor,
        photo,
        shiftId: selectedShiftId,
        createdAt: new Date(),
      });

      setStatus('saved');
      setTimeout(() => {
        setName('');
        setLastName('');
        setDni('');
        setPhoto(null);
        setDescriptor(null);
        setStatus('form');
        setFaceDetected(false);
        setStep('data');
      }, 2500);
    } catch (_err) {
      setErrorMsg('Error al guardar.');
      setStatus('error');
    }
  };

  const canProceedToShift = name.trim() && lastName.trim() && dni.trim().length === 8;
  const canProceedToPhoto = selectedShiftId !== null;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <h1 className="text-xl font-bold text-white mb-1">Registrar Trabajador</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-4">
        {['Datos', 'Horario', 'Rostro'].map((label, i) => {
          const stepNames = ['data', 'shift', 'photo'] as const;
          const isActive = step === stepNames[i];
          const isDone = stepNames.indexOf(step) > i;
          return (
            <div key={label} className="flex items-center gap-2">
              <button
                onClick={() => isDone && setStep(stepNames[i])}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : isDone
                      ? 'bg-blue-600/30 text-blue-400'
                      : 'bg-slate-800 text-slate-500'
                }`}
              >
                {i + 1}. {label}
              </button>
              {i < 2 && <div className="w-4 h-px bg-slate-700" />}
            </div>
          );
        })}
      </div>

      <div className="max-w-lg mx-auto">
        {/* Step 1: Personal Data */}
        {step === 'data' && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Nombre</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Juan"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Apellido</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Perez Garcia"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">DNI</label>
              <input
                type="text"
                inputMode="numeric"
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="72345678"
                maxLength={8}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
            <button
              onClick={() => setStep('shift')}
              disabled={!canProceedToShift}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold py-3 rounded-lg transition-colors mt-2"
            >
              Siguiente: Seleccionar Horario
            </button>
          </div>
        )}

        {/* Step 2: Shift Selection */}
        {step === 'shift' && (
          <div>
            <p className="text-slate-400 text-sm mb-3">
              Seleccione el horario de trabajo para <strong className="text-white">{name} {lastName}</strong>
            </p>
            <div className="grid gap-2 grid-cols-2 mb-4">
              {shifts.map((shift) => (
                <ShiftCard
                  key={shift.id}
                  shift={shift}
                  selected={selectedShiftId === shift.id}
                  onSelect={() => setSelectedShiftId(shift.id!)}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setStep('data')}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-3 rounded-lg transition-colors text-sm"
              >
                Atras
              </button>
              <button
                onClick={() => setStep('photo')}
                disabled={!canProceedToPhoto}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold py-3 rounded-lg transition-colors text-sm"
              >
                Siguiente: Capturar Rostro
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Photo Capture */}
        {step === 'photo' && (
          <div>
            <p className="text-slate-400 text-sm mb-3">
              Capture el rostro de <strong className="text-white">{name} {lastName}</strong>
            </p>

            {!photo ? (
              <>
                <div className="aspect-[4/3] rounded-xl overflow-hidden mb-3">
                  <CameraFeed
                    ref={cameraRef}
                    active={true}
                    onFrame={handleCheckFace}
                    frameInterval={1000}
                  />
                </div>
                <div className="text-center mb-2">
                  {faceDetected ? (
                    <span className="text-emerald-400 text-sm font-medium">Rostro detectado</span>
                  ) : (
                    <span className="text-slate-500 text-sm">Buscando rostro...</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setStep('shift')}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-3 rounded-lg transition-colors text-sm"
                  >
                    Atras
                  </button>
                  <button
                    onClick={handleCapture}
                    disabled={!faceDetected || status === 'capturing'}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold py-3 rounded-lg transition-colors text-sm"
                  >
                    {status === 'capturing' ? 'Capturando...' : 'Capturar Rostro'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-center mb-4">
                  <img
                    src={photo}
                    alt="Rostro"
                    className="w-28 h-28 rounded-xl mx-auto object-cover border-2 border-emerald-500/50"
                  />
                  <p className="text-emerald-400 text-sm mt-2 font-medium">Rostro capturado</p>
                  <button
                    onClick={() => { setPhoto(null); setDescriptor(null); setStatus('form'); }}
                    className="text-slate-400 text-xs underline mt-1"
                  >
                    Volver a capturar
                  </button>
                </div>

                {status === 'captured' && (
                  <button
                    onClick={handleSave}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
                  >
                    Guardar Trabajador
                  </button>
                )}
                {status === 'saving' && (
                  <div className="flex items-center justify-center gap-2 py-3 text-blue-400">
                    <div className="animate-spin w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full" />
                    <span className="text-sm">Guardando...</span>
                  </div>
                )}
                {status === 'saved' && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4 text-center">
                    <p className="text-emerald-400 font-semibold text-lg">Trabajador registrado!</p>
                  </div>
                )}
              </>
            )}

            {status === 'error' && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mt-3">
                <p className="text-red-400 text-sm">{errorMsg}</p>
                <button
                  onClick={() => setStatus(photo ? 'captured' : 'form')}
                  className="text-red-300 text-xs underline mt-1"
                >
                  Intentar de nuevo
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
