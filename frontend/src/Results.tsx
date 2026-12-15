import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from './api';
import type { Experiment, MetricsResponse } from './types';

const percent = new Intl.NumberFormat('fr-FR', {
  style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const formatPercent = (value: number) => percent.format(value / 100);
const distance = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const trainingMethods: Record<string, string> = {
  'Real only': 'Images réelles seules',
  'Classical augmentation': 'Augmentation classique',
  'CVAE augmentation': 'Augmentation par CVAE',
  'cGAN augmentation': 'Augmentation par cGAN',
  'CVAE synthetic only': 'Images synthétiques du CVAE seules',
  'cGAN synthetic only': 'Images synthétiques du cGAN seules',
};
const methodNames: Record<string, string> = { classical: 'Classique', cvae: 'CVAE', cgan: 'cGAN V2.1' };
const metricRows = [
  ['Exactitude', 'accuracy'], ['Exactitude équilibrée', 'balanced_accuracy'], ['F1 macro', 'macro_f1'], ['Rappel DF', 'df_recall'], ['F1 DF', 'df_f1'],
] as const;

function PerformanceChart({ data, tstr = false }: { data: Experiment[]; tstr?: boolean }) {
  return <div className="h-64 w-full min-w-0" role="img" aria-label={tstr ? 'Comparaison des performances après entraînement sur images réelles ou synthétiques' : 'F1 macro et rappel du dermatofibrome pour les expériences E1 à E4'}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 12, right: 8, bottom: 8, left: -12 }} barGap={4}>
        <CartesianGrid stroke="#e3eaed" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="experiment" tick={{ fontSize: 12, fill: '#5c717c' }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tickFormatter={(value: number) => `${value} %`} tick={{ fontSize: 11, fill: '#5c717c' }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(value) => formatPercent(Number(value))} contentStyle={{ borderRadius: 10, borderColor: '#dce6e9', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
        {tstr && <Bar dataKey="accuracy" name="Exactitude" fill="#58869c" radius={[4, 4, 0, 0]} maxBarSize={35} />}
        <Bar dataKey="macro_f1" name="F1 macro" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={35} />
        <Bar dataKey={tstr ? 'balanced_accuracy' : 'df_recall'} name={tstr ? 'Exactitude équilibrée' : 'Rappel DF'} fill="#a28acf" radius={[4, 4, 0, 0]} maxBarSize={35} />
      </BarChart>
    </ResponsiveContainer>
  </div>;
}

function ExperimentsTable({ experiments }: { experiments: Experiment[] }) {
  return <div className="overflow-x-auto"><table className="w-full border-collapse" aria-label="Résultats de classification des six expériences">
    <thead className="border-b border-line bg-slate-50"><tr><th className="table-cell font-semibold text-muted" scope="col">Expérience</th><th className="table-cell font-semibold text-muted" scope="col">Données d’entraînement</th>{metricRows.map(([label]) => <th key={label} className="table-cell text-right font-semibold text-muted" scope="col">{label}</th>)}</tr></thead>
    <tbody>{experiments.map((row) => <tr key={row.experiment} className={`border-b border-line last:border-0 ${row.experiment === 'E2' ? 'bg-brand-50/60' : ''}`}>
      <th scope="row" className="table-cell font-semibold">{row.experiment}</th><td className="table-cell">{trainingMethods[row.method] ?? row.method}</td>
      {metricRows.map(([label, key]) => <td key={label} className={`table-cell text-right tabular-nums ${row.experiment === 'E2' ? 'font-semibold text-brand-700' : ''}`}>{formatPercent(row[key])}</td>)}
    </tr>)}</tbody>
  </table></div>;
}

function Audit({ data }: { data: MetricsResponse }) {
  const audit = data.memorization;
  const rows: { title: string; values: number[]; decimal: boolean }[] = [
    { title: 'Copies exactes d’images d’entraînement', values: audit.exact_training_copies, decimal: false },
    { title: 'RMSE médiane du plus proche voisin (pixels)', values: audit.median_pixel_rmse, decimal: true },
    { title: 'Distance cosinus médiane (CNN)', values: audit.median_cnn_cosine_distance, decimal: true },
    { title: 'SSIM médian après présélection', values: audit.median_shortlisted_ssim, decimal: true },
    { title: 'SSIM maximal après présélection', values: audit.maximum_shortlisted_ssim, decimal: true },
  ];
  return <section className="panel overflow-hidden">
    <div className="p-4 sm:p-5">
      <h2 className="section-title">Analyse de la mémorisation</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">Pour chaque méthode, {audit.sample_count_per_method} images de DF ont été comparées aux 7 007 images d’entraînement.</p>
    </div>
    <div className="overflow-x-auto"><table className="w-full" aria-label="Mesures de mémorisation">
      <thead className="border-y border-line bg-slate-50"><tr><th className="table-cell font-semibold text-muted" scope="col">Mesure</th>{audit.methods.map((method) => <th className="table-cell text-right font-semibold text-muted" key={method} scope="col">{methodNames[method] ?? method}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr className="border-b border-line last:border-0" key={row.title}><th className="table-cell font-medium" scope="row">{row.title}</th>{row.values.map((value, i) => <td key={i} className="table-cell text-right tabular-nums">{row.decimal ? distance.format(value) : value}</td>)}</tr>)}</tbody>
    </table></div>
    <div className="border-t border-line bg-slate-50 px-5 py-4 text-xs leading-relaxed text-muted md:px-6">Aucune copie exacte n’a été détectée. Le SSIM porte sur une présélection. Le flou, les artefacts et les biais du CNN influencent la similarité. Ces tests ne permettent ni d’exclure les quasi-copies ni de garantir la confidentialité.</div>
  </section>;
}

export default function Results() {
  const [data, setData] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try { setData(await api.metrics()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Impossible de charger les mesures.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const E2 = data?.experiments.find((item) => item.experiment === 'E2');
  const E3 = data?.experiments.find((item) => item.experiment === 'E3');
  const controlled = data?.experiments.filter((item) => ['E1', 'E2', 'E3', 'E4'].includes(item.experiment)) ?? [];
  const tstr = data?.experiments.filter((item) => ['E1', 'E5', 'E6'].includes(item.experiment)) ?? [];
  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-3xl font-semibold tracking-tight">Résultats de recherche</h1><p className="mt-1 text-sm text-muted">Mesures issues des expériences réalisées dans les notebooks.</p></div>
      <button type="button" onClick={() => void refresh()} className="secondary-button" disabled={loading}><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Actualiser les mesures</button>
    </header>
    {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle size={18} className="shrink-0" />{error}{data && ' Les mesures précédentes restent affichées.'}</div>}
    {loading && !data && <div className="panel flex min-h-[280px] items-center justify-center gap-3 text-sm text-muted" role="status"><Loader2 size={21} className="animate-spin text-brand-600" /> Chargement des mesures…</div>}
    {data && <>
      <dl className="grid grid-cols-2 gap-4 border-b border-line pb-4 sm:grid-cols-4">
        <div><dt className="text-xs text-muted">Images réelles de test</dt><dd className="font-semibold tabular-nums">{data.test_size.toLocaleString('fr-FR')}</dd></div>
        <div><dt className="text-xs text-muted">Dermatofibromes (DF) du jeu de test</dt><dd className="font-semibold tabular-nums">{data.df_support}</dd></div>
        <div><dt className="text-xs text-muted">F1 macro · E2</dt><dd className="font-semibold tabular-nums">{E2 ? formatPercent(E2.macro_f1) : '–'}</dd></div>
        <div><dt className="text-xs text-muted">Rappel DF · E3</dt><dd className="font-semibold tabular-nums">{E3 ? formatPercent(E3.df_recall) : '–'}</dd></div>
      </dl>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="panel min-w-0 p-5 md:p-6"><h2 className="section-title">Augmentation contrôlée · E1–E4</h2><p className="mt-1 text-xs text-muted">Même architecture de CNN, test sur images réelles</p><PerformanceChart data={controlled} /><p className="border-t border-line pt-3 text-xs leading-relaxed text-muted">L’augmentation classique obtient les meilleurs résultats globaux. Par rapport à E1, le CVAE et le cGAN améliorent le rappel des DF, mais réduisent le F1 macro et l’exactitude équilibrée.</p></section>
        <section className="panel min-w-0 p-5 md:p-6"><h2 className="section-title">Entraînement synthétique, test réel · E5–E6</h2><p className="mt-1 text-xs text-muted">E1 sert de référence sur données réelles.</p><PerformanceChart data={tstr} tstr /><p className="border-t border-line pt-3 text-xs leading-relaxed text-muted">Le CVAE obtient de meilleurs scores globaux que le cGAN. Les deux classifieurs restent en dessous d’E1 et aucun n’a prédit la classe DF. La sélection repose sur des données réelles de validation.</p></section>
      </div>
      <section className="panel overflow-hidden">
        <div className="p-4 sm:p-5"><h2 className="section-title">Comparaison des expériences</h2><p className="mt-1 text-xs text-muted">E1 sert de référence avec un entraînement sur images réelles uniquement.</p></div>
        <ExperimentsTable experiments={data.experiments} />
      </section>
      <Audit data={data} />
      <section className="panel p-4 sm:p-5">
        <h2 className="section-title">Sensibilité au conditionnement par classe</h2>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">Écart absolu moyen des pixels par rapport à la classe DF, à vecteurs latents fixes. Cette mesure porte uniquement sur les variations de pixels.</p>
        <dl className="mt-3 flex gap-6">
          {(['cvae', 'cgan'] as const).map((model) => <div key={model}><dt className="text-xs text-muted">{methodNames[model]}</dt><dd className="font-semibold tabular-nums">{formatPercent(data.conditioning_pixel_sensitivity_percent[model])}</dd></div>)}
        </dl>
      </section>
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950"><strong>Limites de l’étude.</strong> Une seule graine et {data.df_support} images de DF pour le test. L’analyse de mémorisation couvre uniquement les images candidates DF initiales et ne garantit pas la confidentialité. Le protocole TSTR réutilise le jeu de test réel et s’appuie sur des données réelles de validation. Les résultats ne démontrent ni utilité clinique ni amélioration stable d’une graine à l’autre.</section>
    </>}
  </div>;
}
