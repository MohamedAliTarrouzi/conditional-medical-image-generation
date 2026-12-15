import { CLASSES, MODELS } from './data';

const splits = [['Entraînement', '7 007'], ['Validation', '1 003'], ['Test', '2 005']];
const steps = [
  { title: 'Préparation des données', detail: 'Conserver les partitions officielles de DermaMNIST+ et les images RVB de 64 × 64 pixels.' },
  { title: 'Entraînement des générateurs', detail: 'Conditionner chaque modèle sur l’une des sept classes avec un codage binaire à une seule composante active et un espace latent à 128 dimensions.' },
  { title: 'Évaluation de l’augmentation', detail: 'Comparer les données réelles seules (E1) aux augmentations classique, par CVAE et par cGAN (E2 à E4). Ajouter 80 images de dermatofibromes à chaque jeu d’entraînement augmenté.' },
  { title: 'Mémorisation et transfert', detail: 'Rechercher les copies exactes et les plus proches voisins. Entraîner E5 et E6 sur des images synthétiques et les tester sur des images réelles.' },
];

export default function Methodology() {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Méthodologie</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">MedGen AI étudie si les images dermoscopiques synthétiques améliorent la classification des lésions rares et si les générateurs reproduisent des images d’entraînement.</p>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="panel p-4 sm:p-5">
          <h2 className="section-title">DermaMNIST+</h2>
          <p className="mt-1 text-sm text-muted">10 015 images dermoscopiques réparties en 7 classes.</p>
          <dl className="my-4 grid grid-cols-[auto_auto_auto] gap-2 rounded-lg bg-slate-50 p-3">
            {splits.map(([label, value]) => (
              <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>
            ))}
          </dl>
          <h3 className="mb-3 text-sm font-semibold">Répartition des classes à l’entraînement</h3>
          <ul className="space-y-2">
            {CLASSES.map((item) => (
              <li key={item.id} className="grid grid-cols-[3rem_minmax(0,1fr)_3rem] items-center gap-2 text-xs">
                <span className={`font-semibold ${item.id === 3 ? 'text-brand-700' : ''}`} title={item.name}>{item.code}</span>
                <div aria-hidden="true" className="h-2 rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${item.id === 3 ? 'bg-brand-600' : 'bg-slate-400'}`} style={{ width: `${item.count / 7007 * 100}%`, minWidth: 4 }} />
                </div>
                <span className="text-right tabular-nums text-muted">{item.count.toLocaleString('fr-FR')}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-brand-900">Le dermatofibrome (DF, classe 3) représente 1,14 % du jeu d’entraînement et 23 images réelles du jeu de test.</p>
        </section>

        <section className="panel p-4 sm:p-5">
          <h2 className="section-title">Inférence conditionnelle</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">À partir d’un vecteur de bruit à 128 dimensions et d’une classe, le générateur préentraîné produit une image PNG en RVB de 64 × 64 pixels.</p>
          <div className="mt-3 divide-y divide-line">
            {(['cvae', 'cgan'] as const).map((id) => {
              const model = MODELS[id];
              return <div className="py-3 last:pb-0" key={id}>
                <h3 className="text-sm font-semibold" style={{ color: model.color }}>{model.label} <span className="font-normal text-muted">· Époque {model.epoch}</span></h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">{model.longName}. {model.detail}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">Sortie {model.output}. Normalisation du PNG par <code>{id === 'cvae' ? 'x' : '(x + 1) / 2'}</code>.</p>
              </div>;
            })}
          </div>
        </section>

        <section className="panel p-4 sm:p-5">
          <h2 className="section-title">Protocole expérimental</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">
            {steps.map(({ title, detail }) => <li key={title}><strong className="font-semibold text-ink">{title}.</strong> {detail}</li>)}
          </ol>
          <p className="mt-4 text-xs leading-relaxed text-muted">Le GAN V1 a été écarté faute de convergence. La V2 a servi à analyser le problème. La V2.1 corrige la gestion du mode du discriminateur pendant l’optimisation du générateur. La cause de l’échec de la V1 reste incertaine.</p>
        </section>

        <section className="panel p-4 sm:p-5">
          <h2 className="section-title">Limites</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
            <li>Une seule graine d’entraînement et le faible nombre de DF dans le jeu de test limitent la portée des résultats.</li>
            <li>Une même lésion peut figurer dans plusieurs partitions officielles.</li>
            <li>Les images ont une faible résolution et le conditionnement reste imparfait. Le CVAE peut produire du flou et le cGAN des artefacts.</li>
            <li>Les contrôles de similarité et de copies exactes ne suffisent pas à garantir la confidentialité.</li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-muted">MedMNIST+ est issu de HAM10000 et distribué sous licence CC BY-NC 4.0. <a className="font-medium text-brand-700 underline" href="https://medmnist.com/" target="_blank" rel="noreferrer">Détails du jeu de données</a></p>
        </section>
      </div>
    </div>
  );
}
