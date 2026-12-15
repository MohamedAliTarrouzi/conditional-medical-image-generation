import { useState, type FormEvent } from 'react';
import { Download, Image as ImageIcon, Loader2, Shuffle } from 'lucide-react';
import { api, newSeed } from './api';
import { CLASSES, MODELS } from './data';
import type { GenerationMode, GenerationResponse, HealthResponse, ModelId } from './types';

type Props = { health: HealthResponse | null };
const choices: { id: GenerationMode; label: string }[] = [
  { id: 'cvae', label: MODELS.cvae.label },
  { id: 'cgan', label: MODELS.cgan.label },
  { id: 'compare', label: 'Comparer' },
];

function Gallery({ run, compact = false }: { run: GenerationResponse; compact?: boolean }) {
  return (
    <section aria-label={`Images du modèle ${MODELS[run.model].label}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: MODELS[run.model].color }} />
          <h3 className="font-semibold text-ink">{MODELS[run.model].label}</h3>
        </div>
        <span className="text-xs text-muted">{run.requested_class} · Graine {run.seed}</span>
      </div>
      <div className={`grid grid-cols-2 gap-3 ${compact ? "" : "sm:grid-cols-3 xl:grid-cols-4"}`}>
        {run.images.map((image, index) => (
          <article key={image.filename} className="overflow-hidden rounded-lg border border-line bg-white">
            <img src={image.data_url} alt={`Image dermoscopique synthétique ${index + 1}, classe demandée ${run.requested_class}, générée par ${MODELS[run.model].label}`} className="aspect-square w-full bg-slate-100 object-contain" />
            <div className="flex items-center justify-between gap-1 pl-3 pr-1">
              <p className="text-xs font-medium text-muted">Image {index + 1}</p>
              <a href={image.data_url} download={image.filename} title="Télécharger le PNG" aria-label={`Télécharger l’image ${index + 1} du modèle ${MODELS[run.model].label}`} className="rounded-md p-2 text-brand-700 hover:bg-brand-50"><Download size={16} /></a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function Studio({ health }: Props) {
  const [mode, setMode] = useState<GenerationMode>('cvae');
  const [classId, setClassId] = useState(3);
  const [count, setCount] = useState('4');
  const [seed, setSeed] = useState('42');
  const [busy, setBusy] = useState(false);
  const [runs, setRuns] = useState<GenerationResponse[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [active, setActive] = useState<ModelId | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);

  const n = Number(count);
  const seedNumber = Number(seed);
  const countValid = count.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= 32;
  const seedValid = seed.trim() === '' || (/^\d+$/.test(seed.trim()) && Number.isInteger(seedNumber) && seedNumber >= 0 && seedNumber <= 4294967295);
  const selected: ModelId[] = mode === 'compare' ? ['cvae', 'cgan'] : [mode];
  const unavailable = selected.filter((id) => health && !health.models[id]);
  const totalImages = runs.reduce((sum, run) => sum + run.images.length, 0);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !countValid || !seedValid || unavailable.length > 0) return;
    setBusy(true); setErrors([]); setRuns([]); setElapsed(null);
    const started = performance.now();
    const actualSeed = seed.trim() === '' ? newSeed() : seedNumber;
    setSeed(String(actualSeed));
    // Sequential requests reduce peak memory on CPU-only systems.
    // The existing backend samples the same latent vectors for a shared seed.
    try {
      for (const model of selected) {
        setActive(model);
        try {
          const run = await api.generate({ model, class_id: classId, count: n, seed: actualSeed });
          if (run.model !== model || run.class_id !== classId || run.count !== n || run.seed !== actualSeed || run.images.length !== n || !run.images.every((image) => image.data_url.startsWith('data:image/png;base64,'))) {
            throw new Error('Réponse inattendue. Vérifiez la version du serveur.');
          }
          setRuns((previous) => [...previous, run]);
        } catch (error) {
          setErrors((previous) => [...previous, `${MODELS[model].label}: ${error instanceof Error ? error.message : 'La génération a échoué.'}`]);
        }
      }
    } finally {
      setActive(null); setBusy(false); setElapsed((performance.now() - started) / 1000);
    }
  }

  function downloadManifest() {
    const manifest = runs.map(({ model, class_id, requested_class, seed, count, disclaimer, images }) => ({ model, class_id, requested_class, seed, count, disclaimer, filenames: images.map(({ filename }) => filename) }));
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url; link.download = `medgen_run_${runs[0]?.seed ?? 'metadata'}.json`;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Générateur d’images</h1>
        <p className="mt-1 text-sm text-muted">Choisissez une classe de lésion pour générer des images dermoscopiques synthétiques.</p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <form onSubmit={generate} className="panel min-w-0 p-4 sm:p-5" aria-label="Paramètres de génération">
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-medium">Modèle</p>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Modèle">
                {choices.map(({ id, label }) => (
                  <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}
                    className={`rounded-md border px-1 py-2 text-xs font-semibold transition ${mode === id ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-transparent text-muted hover:bg-white'}`}>
                    {label}
                  </button>
                ))}
              </div>
              {mode === 'compare' && <p className="mt-1.5 text-xs text-muted">Les deux modèles utilisent la même classe, le même nombre d’images et la même graine.</p>}
            </div>
            <div>
              <label htmlFor="lesion" className="mb-1.5 block text-sm font-medium">Classe de lésion</label>
              <select id="lesion" value={classId} onChange={(e) => setClassId(Number(e.target.value))} className="field">
                {CLASSES.map((item) => <option key={item.id} value={item.id}>{item.code} — {item.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="count" className="mb-1.5 block text-sm font-medium">{mode === 'compare' ? 'Images par modèle' : 'Nombre d’images'}</label>
              <input id="count" type="number" min={1} max={32} step={1} value={count} onChange={(e) => setCount(e.target.value)}
                className="field" aria-invalid={!countValid} aria-describedby="count-help" required />
              <p id="count-help" className={`mt-1.5 text-xs ${countValid ? 'text-muted' : 'text-red-700'}`}>
                {countValid ? 'De 1 à 32 par modèle' : 'Saisissez un entier de 1 à 32.'}
              </p>
            </div>
            <div>
              <label htmlFor="seed" className="mb-1.5 block text-sm font-medium">Graine aléatoire</label>
              <div className="flex gap-2">
                <input id="seed" type="text" inputMode="numeric" value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="Aléatoire si vide"
                  className="field min-w-0" aria-invalid={!seedValid} aria-describedby="seed-help" />
                <button type="button" aria-label="Tirer une nouvelle graine" title="Tirer une nouvelle graine" onClick={() => setSeed(String(newSeed()))} className="secondary-button">
                  <Shuffle size={16} aria-hidden="true" />
                </button>
              </div>
              <p id="seed-help" className={`mt-1.5 text-xs ${seedValid ? 'text-muted' : 'text-red-700'}`}>
                {seedValid ? 'Gardez la même graine et les mêmes paramètres pour reproduire les images.' : 'Saisissez un entier de 0 à 4 294 967 295 ou laissez le champ vide.'}
              </p>
            </div>
          </fieldset>
          {unavailable.length > 0 && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-950">
            Impossible de charger {unavailable.map((id) => MODELS[id].label).join(' et ')}. Vérifiez les fichiers des modèles puis réessayez.
          </p>}
          <button type="submit" disabled={busy || !countValid || !seedValid || unavailable.length > 0} className="primary-button mt-4 w-full">
            {mode === 'compare' ? 'Générer et comparer' : 'Générer les images'}
          </button>
        </form>

        <section className="panel min-w-0 p-4 sm:p-5" aria-labelledby="gallery-title">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="gallery-title" className="section-title">Images synthétiques</h2>
            {runs.length > 0 && <button type="button" className="secondary-button" disabled={busy} onClick={downloadManifest}>
              <Download size={15} aria-hidden="true" /> Métadonnées
            </button>}
          </div>
          {errors.length > 0 && <div role="alert" className="mb-4 space-y-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {errors.map((error) => <p key={error}>{error}</p>)}
          </div>}
          {runs.length === 0 && !busy && errors.length === 0 && (
            <div className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-lg bg-slate-50 px-4 text-center lg:min-h-72">
              <ImageIcon size={26} className="text-brand-600" aria-hidden="true" />
              <p className="text-sm text-muted">Les images générées apparaîtront ici.</p>
            </div>
          )}
          {runs.length > 0 && (
            <div className={`grid gap-5 ${runs.length === 2 ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
              {runs.map((run) => <Gallery key={run.model} run={run} compact={runs.length === 2} />)}
            </div>
          )}
          <p role="status" className={`flex items-center gap-2 text-xs text-muted ${busy || totalImages ? 'mt-4' : ''}`}>
            {busy ? <>
              <Loader2 size={16} className="animate-spin text-brand-600" aria-hidden="true" />
              Génération {active && `avec ${MODELS[active].label}`}…
            </> : totalImages > 0 && `${totalImages} ${totalImages === 1 ? 'image' : 'images'} · ${elapsed?.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`}
          </p>
        </section>
      </div>
    </div>
  );
}
