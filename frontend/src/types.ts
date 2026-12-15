export type ModelId = 'cvae' | 'cgan';
export type GenerationMode = ModelId | 'compare';
export type PageId = 'studio' | 'results' | 'methodology';

export interface HealthResponse {
  status: string;
  device: string;
  models: Record<ModelId, boolean>;
}
export interface GenerationRequest {
  model: ModelId;
  class_id: number;
  count: number;
  seed: number | null;
}
export interface GeneratedImage {
  filename: string;
  data_url: string;
}
export interface GenerationResponse {
  model: ModelId;
  class_id: number;
  requested_class: string;
  seed: number;
  count: number;
  images: GeneratedImage[];
  disclaimer: string;
}
export interface Experiment {
  experiment: string;
  method: string;
  accuracy: number;
  balanced_accuracy: number;
  macro_f1: number;
  df_recall: number;
  df_f1: number;
}
export interface Memorization {
  methods: string[];
  sample_count_per_method: number;
  exact_training_copies: number[];
  median_pixel_rmse: number[];
  median_cnn_cosine_distance: number[];
  median_shortlisted_ssim: number[];
  maximum_shortlisted_ssim: number[];
}
export interface MetricsResponse {
  unit: 'percent';
  test_size: number;
  df_support: number;
  experiments: Experiment[];
  memorization: Memorization;
  conditioning_pixel_sensitivity_percent: Record<ModelId, number>;
  limitations: string;
}
