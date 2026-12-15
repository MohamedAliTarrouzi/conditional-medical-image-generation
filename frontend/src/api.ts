import type { GenerationRequest, GenerationResponse, HealthResponse, MetricsResponse } from './types';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

function detailMessage(detail: unknown): string | undefined {
  if (detail === 'Requested model checkpoint is unavailable. Check server logs.') {
    return 'Le modèle demandé est indisponible. Consultez les journaux du serveur.';
  }
  if (detail === 'Invalid model output') return 'Le modèle a produit une image invalide.';
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {
      count: 'Le nombre d’images doit être compris entre 1 et 32.',
      seed: 'La graine doit être un entier de 0 à 4 294 967 295.',
      class_id: 'Choisissez une classe de lésion valide.',
      model: 'Choisissez un modèle valide.',
    };
    return detail.map((item) => {
      const field = Array.isArray(item?.loc) ? item.loc.at(-1) : undefined;
      return fields[field] ?? 'Paramètre invalide.';
    }).join(' ');
  }
  return undefined;
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = 120_000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${BASE}${path}`, { ...init, signal: controller.signal });
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { detail?: unknown } | null;
      throw new Error(detailMessage(body?.detail) ?? `Échec de la requête à l’API (HTTP ${response.status}).`);
    }
    return await response.json() as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Le délai de réponse de l’API est dépassé. Vérifiez le serveur ou réduisez le nombre d’images.');
    }
    if (error instanceof TypeError) {
      throw new Error('Connexion à FastAPI impossible. Vérifiez que le serveur est en marche.');
    }
    if (error instanceof SyntaxError) throw new Error('La réponse de l’API est illisible.');
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}
export const api = {
  health: () => request<HealthResponse>('/api/health', undefined, 8000),
  metrics: () => request<MetricsResponse>('/api/metrics', undefined, 15000),
  generate: (body: GenerationRequest) => request<GenerationResponse>('/api/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }),
};

export function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}
