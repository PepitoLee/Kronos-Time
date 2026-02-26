import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { MarkingPage } from './pages/MarkingPage';
import { RegisterPage } from './pages/RegisterPage';
import { WorkersPage } from './pages/WorkersPage';
import { HistoryPage } from './pages/HistoryPage';
import { ShiftsPage } from './pages/ShiftsPage';
import { loadModels } from './lib/face-service';

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadModels()
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Model load error:', err);
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
      });
  }, []);

  if (error) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-lg font-bold text-white mb-2">
            Error de Inicializacion
          </h1>
          <p className="text-red-400 text-sm mb-5">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold text-lg mx-auto mb-5">
            K
          </div>
          <h1 className="text-xl font-bold text-white mb-1">KRONOS Time</h1>
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto my-5" />
          <p className="text-slate-400 text-sm">
            Cargando modelos de reconocimiento facial...
          </p>
          <p className="text-slate-600 text-xs mt-1">
            Primera carga puede tomar unos segundos
          </p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<MarkingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/shifts" element={<ShiftsPage />} />
          <Route path="/workers" element={<WorkersPage />} />
          <Route path="/history" element={<HistoryPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
