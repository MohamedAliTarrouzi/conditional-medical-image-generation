import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle } from 'lucide-react';
import { api } from './api';
import { DISCLAIMER, MODELS } from './data';
import Studio from './Studio';
import Methodology from './Methodology';
import type { HealthResponse, PageId } from './types';

const Results = lazy(() => import('./Results'));
const pages = [
  { id: 'studio', label: 'Générateur' },
  { id: 'results', label: 'Résultats' },
  { id: 'methodology', label: 'Méthodologie' },
] as const;

export default function App() {
  const [page, setPage] = useState<PageId>('studio');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      setHealth(await api.health());
    } catch (error) {
      setHealth(null);
      setHealthError(error instanceof Error ? error.message : 'Serveur indisponible.');
    } finally {
      setHealthLoading(false);
    }
  }, []);
  useEffect(() => { void checkHealth(); }, [checkHealth]);

  function navigate(id: PageId) {
    setPage(id);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return (
    <div className="min-h-screen">
      <header className="bg-[#102c39] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-2 text-lg font-semibold tracking-tight">
            <Activity size={22} className="text-teal-200" aria-hidden="true" />
            <span>MedGen <span className="text-teal-200">AI</span></span>
          </div>
          <nav aria-label="Navigation principale" className="flex w-full justify-between gap-1 sm:w-auto">
            {pages.map(({ id, label }) => (
              <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}
                className={`rounded-md px-1 py-2 text-xs font-medium transition sm:px-3 sm:text-sm ${page === id ? 'bg-white/[.12] text-teal-200' : 'text-slate-300 hover:bg-white/[.06] hover:text-white'}`}>
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-950">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span><strong>Usage réservé à la recherche.</strong> {DISCLAIMER}</span>
        </p>
        {healthError && <p className="rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-muted" role="alert">
          {healthError} <button type="button" className="ml-1 font-semibold text-brand-700 underline" onClick={() => void checkHealth()}>Réessayer</button>
        </p>}
        {health && health.status !== 'ready' && <p className="text-sm text-muted">
          {(['cvae', 'cgan'] as const).map((id) => `${MODELS[id].label} ${health.models[id] ? 'disponible' : 'indisponible'}`).join(' · ')}
          <button type="button" className="ml-2 font-semibold text-brand-700 underline" disabled={healthLoading} onClick={() => void checkHealth()}>Réessayer</button>
        </p>}
        <div hidden={page !== 'studio'}><Studio health={health} /></div>
        {page === 'results' && <Suspense fallback={<p role="status" className="text-sm text-muted">Chargement des résultats…</p>}><Results /></Suspense>}
        {page === 'methodology' && <Methodology />}
      </main>
    </div>
  );
}
