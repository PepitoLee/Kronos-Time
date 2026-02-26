import {
  useRef,
  useEffect,
  useState,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from 'react';

interface CameraFeedProps {
  onFrame?: (video: HTMLVideoElement) => void;
  frameInterval?: number;
  active?: boolean;
  mirrored?: boolean;
}

export interface CameraFeedRef {
  getVideo: () => HTMLVideoElement | null;
}

export const CameraFeed = forwardRef<CameraFeedRef, CameraFeedProps>(
  ({ onFrame, frameInterval = 500, active = true, mirrored = true }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [cameraReady, setCameraReady] = useState(false);

    useImperativeHandle(ref, () => ({
      getVideo: () => videoRef.current,
    }));

    const startCamera = useCallback(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadeddata = () => setCameraReady(true);
        }
      } catch (_err) {
        setError(
          'No se pudo acceder a la camara. Verifique los permisos del navegador.',
        );
      }
    }, []);

    const stopCamera = useCallback(() => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      setCameraReady(false);
    }, []);

    useEffect(() => {
      if (active) {
        startCamera();
      } else {
        stopCamera();
      }
      return () => stopCamera();
    }, [active, startCamera, stopCamera]);

    useEffect(() => {
      if (!cameraReady || !onFrame || !active) return;

      intervalRef.current = setInterval(() => {
        if (videoRef.current && videoRef.current.readyState === 4) {
          onFrame(videoRef.current);
        }
      }, frameInterval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };
    }, [cameraReady, onFrame, frameInterval, active]);

    if (error) {
      return (
        <div className="flex items-center justify-center w-full h-full bg-slate-900 rounded-2xl border border-red-500/30">
          <div className="text-center p-8">
            <div className="text-5xl mb-4">📷</div>
            <p className="text-red-400">{error}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="relative w-full h-full overflow-hidden rounded-2xl bg-slate-900">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${mirrored ? 'scale-x-[-1]' : ''}`}
        />
        {!cameraReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
            <div className="text-center">
              <div className="animate-spin w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-slate-400 text-sm">Iniciando camara...</p>
            </div>
          </div>
        )}
      </div>
    );
  },
);

CameraFeed.displayName = 'CameraFeed';
