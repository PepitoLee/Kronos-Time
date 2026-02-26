import * as faceapi from '@vladmandic/face-api';
import type { Worker } from '../types';

const MODEL_URL = '/models';
const MATCH_THRESHOLD = 0.6;

// ── Singleton model loading (prevents duplicate downloads) ──
let loadPromise: Promise<void> | null = null;
let modelsLoaded = false;

export async function loadModels(): Promise<void> {
  if (modelsLoaded) return;
  if (!loadPromise) {
    loadPromise = _doLoadModels().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }
  return loadPromise;
}

async function _doLoadModels(): Promise<void> {
  console.log('[FaceService] Cargando modelos...');
  await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
  console.log('[FaceService] tinyFaceDetector OK');
  await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
  console.log('[FaceService] faceLandmark68Net OK');
  await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
  console.log('[FaceService] faceRecognitionNet OK');
  modelsLoaded = true;
  console.log('[FaceService] Todos los modelos cargados');
}

export function isModelsLoaded(): boolean {
  return modelsLoaded;
}

export async function detectFace(
  input: HTMLVideoElement | HTMLCanvasElement,
) {
  const result = await faceapi
    .detectSingleFace(input, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptor();
  return result || null;
}

// ── Cached FaceMatcher (rebuilt only when workers change) ──
let cachedMatcher: faceapi.FaceMatcher | null = null;
let cachedWorkerIds: string = '';

function getWorkerFingerprint(workers: Worker[]): string {
  return workers.map((w) => w.id).join(',');
}

export function invalidateMatcherCache(): void {
  cachedMatcher = null;
  cachedWorkerIds = '';
}

export function findMatchingWorker(
  descriptor: Float32Array,
  workers: Worker[],
): { worker: Worker; distance: number } | null {
  if (workers.length === 0) return null;

  const fingerprint = getWorkerFingerprint(workers);
  if (!cachedMatcher || cachedWorkerIds !== fingerprint) {
    const labeledDescriptors = workers.map(
      (w) =>
        new faceapi.LabeledFaceDescriptors(
          w.id!.toString(),
          [new Float32Array(w.faceDescriptor)],
        ),
    );
    cachedMatcher = new faceapi.FaceMatcher(labeledDescriptors, MATCH_THRESHOLD);
    cachedWorkerIds = fingerprint;
  }

  const bestMatch = cachedMatcher.findBestMatch(descriptor);
  if (bestMatch.label === 'unknown') return null;

  const worker = workers.find((w) => w.id!.toString() === bestMatch.label);
  return worker ? { worker, distance: bestMatch.distance } : null;
}

export async function captureDescriptor(
  video: HTMLVideoElement,
): Promise<{ descriptor: number[]; photo: string } | null> {
  const detection = await detectFace(video);
  if (!detection) return null;

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(video, 0, 0);
  const photo = canvas.toDataURL('image/jpeg', 0.8);

  return {
    descriptor: Array.from(detection.descriptor),
    photo,
  };
}
