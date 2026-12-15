import type { ModelId } from './types';

export const CLASSES = [
  { id: 0, code: 'AKIEC', name: 'Kératoses actiniques et carcinome intraépithélial', count: 228 },
  { id: 1, code: 'BCC', name: 'Carcinome basocellulaire', count: 359 },
  { id: 2, code: 'BKL', name: 'Lésions bénignes de type kératosique', count: 769 },
  { id: 3, code: 'DF', name: 'Dermatofibrome', count: 80 },
  { id: 4, code: 'MEL', name: 'Mélanome', count: 779 },
  { id: 5, code: 'NV', name: 'Nævus mélanocytaires', count: 4693 },
  { id: 6, code: 'VASC', name: 'Lésions vasculaires', count: 99 },
] as const;

export const MODELS: Record<ModelId, { label: string; longName: string; detail: string; epoch: number; output: string; color: string }> = {
  cvae: {
    label: 'CVAE', longName: 'Autoencodeur variationnel conditionnel',
    detail: 'L’espace latent probabiliste produit des images plus lisses, souvent floues.',
    epoch: 24, output: 'sigmoïde [0, 1]', color: '#0f766e',
  },
  cgan: {
    label: 'cGAN V2.1', longName: 'DCGAN conditionnel',
    detail: 'La génération antagoniste peut produire des artefacts en damier.',
    epoch: 50, output: 'Tanh [-1, 1]', color: '#7355b4',
  },
};
export const DISCLAIMER = 'Ces images sont synthétiques. La classe demandée n’est pas validée médicalement. Ne les utilisez pas pour établir un diagnostic ou choisir un traitement.';
