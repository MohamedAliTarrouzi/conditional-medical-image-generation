# MedGen AI — Progress Checkpoint

**Last updated:** December 15, 2026 (local frontend verification)
**Internal deadline:** December 15, 2026, 23:59
**Official deadline:** December 18, 2026

## 1. Project status

| Phase | Status |
|---|---|
| Repository initialization; dataset preparation and EDA | Complete |
| Historical CNN baseline | Trained and real-test evaluated |
| CVAE | Trained, used for augmentation and audited |
| Conditional DCGAN V1 | Failed convergence; retained as negative result |
| cGAN V2 diagnostic | Complete (10 epochs) |
| cGAN V2.1 | Complete (50 epochs); used for E4 |
| Private checkpoint dataset | Created; three files verified in Kaggle |
| Synthetic generation | Complete, 240 candidates |
| Controlled classifier comparison E1–E4 | Complete |
| Memorization audit | Complete |
| TSTR E5–E6 | Complete |
| FastAPI backend | Both generators verified locally on CPU |
| React + TypeScript frontend | Production build and local browser checks passed |
| Final report and demonstration | Pending |

All planned experimental phases are complete. No generator retraining is required.

## 2. Technical decisions

- Dermoscopy only: DermaMNIST+ 64 × 64 RGB; seven classes, DF label 3.
- Official split: train 7,007; validation 1,003; test 2,005. DF counts: 80, 12, 23.
- Train counts (labels 0–6): `[228, 359, 769, 80, 779, 4693, 99]`.
- PyTorch on Kaggle T4; one GPU (`cuda:0`). CNN, CVAE and conditional DCGAN; no U-Net.
- CNN: four convolutional blocks, global average pooling, dropout 0.3, seven logits; Adam, LR 0.001, batch 64, 10 epochs, unweighted cross-entropy, seed 42.
- CVAE: latent 128, 30 epochs, epoch 24 selected; one-hot conditioning, MSE + KL, output [0, 1].
- cGAN V2.1: latent 128, 50 epochs, Adam LR 0.0002, betas (0.5, 0.999), batch 64, seed 42; Tanh output [-1, 1].
- Comparative CNNs selected by highest validation macro F1, earliest epoch on tie. Test data loaded after selection.
- React + TypeScript (Vite, Tailwind CSS, Recharts) and FastAPI for research-only generation, download and metrics display.

## 3. Recorded model results

Historical CNN: epoch 3 selected; validation accuracy 71.09%, macro F1 38.03%, balanced accuracy 38.28%, DF recall/F1 0. Real-test accuracy 71.12%, macro F1 39.03%, balanced accuracy 39.41%. Kept as `E1_original` separately from the matched fresh E1.

CVAE: best epoch 24, validation macro loss 58.37176; 30 epochs in 66.9 seconds. Blurry lesion-like images; clinical class fidelity unverified.

| GAN run | Epochs | G loss | D loss | D(real) | D(fake) | Status |
|---|---:|---:|---:|---:|---:|---|
| V1 | 50 | Approx. 0 (reported) | — | Approx. 100% | Approx. 0% | Failed; excluded |
| V2 | 10 | 1.2597 | 0.6283 | 56.90% | 43.18% | Diagnostic improvement |
| V2.1 | 50 | 1.1705 | 0.6163 | 56.28% | 43.64% | Used for augmentation |

Correction: freeze D parameters with `D.requires_grad_(False)` while keeping `D.train()` during G update, then restore parameter gradients. BatchNorm running statistics still update. Track D(fake) during G update and gradient norm separately. V2.1 final D(fake)_G 33.63%, gradient norm 6.5071. The mode change is a plausible contributor, not proven sole cause. No further GAN tuning planned.

## 4. Completed synthetic generation and comparison

Notebook 05 exported 80 classical, 80 CVAE and 80 cGAN DF candidates (uint8, 64 × 64 × 3). No constant samples, exact training matches or internal duplicates. Conditioning sensitivity vs DF averaged 1.77% (CVAE) and 6.80% (cGAN) over the other six classes. This is not medical class accuracy.

Candidate SHA-256 (verified across generation, classification and memorization artifacts):

`0e80721f57ea3d323a7d7c55e09b1f8bd79238a6622825be36d68aa340cc1ea5`

All four CNN experiments used matching architecture and settings. E1 used 7,007 real images; E2–E4 each used 7,087 total with exactly 80 extra DF images. The original baseline is a separate historical reference.

| Real-test metric | E1 | E2 classical | E3 CVAE | E4 cGAN |
|---|---:|---:|---:|---:|
| Accuracy | 73.92% | 75.06% | 73.17% | 73.77% |
| Balanced accuracy | 50.74% | 51.76% | 45.40% | 46.11% |
| Macro F1 | 47.95% | 52.93% | 47.47% | 45.66% |
| DF precision | 0.00% | 20.00% | 16.67% | 5.00% |
| DF recall | 0.00% | 21.74% | 17.39% | 4.35% |
| DF F1 | 0.00% | 20.83% | 17.02% | 4.65% |
| True positive DF / 23 | 0 | 5 | 4 | 1 |
| Selected epoch | 9 | 5 | 4 | 5 |

Conclusion: classical augmentation won overall. Both synthetic methods improved DF recall/F1 but reduced macro F1 and balanced accuracy versus E1. CVAE was stronger than cGAN for DF detection. Single seed, small DF support; do not claim statistical or clinical superiority.

## 5. Memorization audit — complete

Notebook 07 compared 80 candidates per method and 12 real validation DF controls against all 7,007 training images and the 80 training DF images. Used exact hash matches, exact rotation/flip matches, exhaustive nearest pixel RMSE and CNN cosine distance (historical CNN epoch 3), and maximum SSIM over the union of top-10 pixel and top-10 feature neighbors. No test data were loaded for this audit.

| Full training pool | Classical | CVAE | cGAN | Real val DF |
|---|---:|---:|---:|---:|
| Exact train copies | 0 | 0 | 0 | 0 |
| Exact rotation/flip copies | 0 | 0 | 0 | 0 |
| Internal duplicates | 0 | 0 | 0 | 0 |
| Median pixel RMSE | 0.0588 | 0.0587 | 0.0801 | 0.0540 |
| Median CNN cosine distance | 0.0024 | 0.0167 | 0.0175 | 0.0035 |
| Median shortlist-max SSIM | 0.6597 | 0.7777 | 0.3650 | 0.6660 |
| Maximum shortlist SSIM | 0.9063 | 0.8839 | 0.5120 | 0.8731 |
| Nearest feature neighbor is DF | 97.50% | 7.50% | 6.25% | 25.00% |

DF-only median shortlist-max SSIM: classical 0.6580, CVAE 0.7425, cGAN 0.3602, control 0.6658.

No exact memorization detected in the tested candidates; near-copying and privacy risk cannot be ruled out. CVAE blur and cGAN artifacts affect SSIM; low nearest-feature DF rates may reflect imperfect class conditioning, class imbalance and CNN bias. Git tracks eight neighbor grids in the local checkout. Review them before redistribution.

## 6. Backups and GitHub handoff

The local Git index includes the backend, eight neighbor grids, both prediction CSVs and `nearest_neighbors.csv`. The `frontend/` files are untracked, including the lockfile and these two documentation updates. Remote publication status is unverified.

Private Kaggle datasets:
- `mat748/medgen-ai-dermamnist-64`: `dermamnist_64.npz`
- `mat748/medgen-ai-checkpoints`: `cnn_best.pth` (epoch 3), `cvae_best.pth` (epoch 24, `model_state_dict`), `cgan_v2.1_final.pth` (epoch 50, `generator_state_dict`).
- `mat748/medgen-ai-synthetic-data`: `augmentation_candidates.npz`

Keep local backups of:
- `synthetic_generation_results.zip`
- `classification_evaluation_results.zip` (includes `checkpoints/E1_best.pth` through `E4_best.pth`)
- `memorization_analysis_results.zip`
- `tstr_evaluation_results.zip` (includes `checkpoints/E5_best.pth` and `E6_best.pth`)
- Prior CNN/CVAE/GAN result archives and weights.

Commit clean notebooks, aggregate CSVs/JSON manifests and non-image-data plots. Do not commit `.pth`, `.npz`, ZIP archives, real-image grids, sample-level prediction/neighbor exports, or notebooks embedding real images without redistribution review. Existing `.gitignore` excludes weights/NPZ/ZIP but does not exclude all sensitive grids.

## 7. TSTR E5–E6 — complete

Notebook 08 generated 7,007 images per frozen generator, matching the real training class counts with shared fresh latent vectors (seed 46). E5 used CVAE epoch 24; E6 used cGAN V2.1 epoch 50. The CNNs used seed 42, 10 epochs, batch 64, Adam LR 0.001, unweighted cross-entropy. Training was synthetic-only, but checkpoint selection used real validation macro F1. Evaluation used the same real 2,005-image test split as E1–E4, after model selection.

| Test metric | E1 real only | E5 CVAE only | E6 cGAN only |
|---|---:|---:|---:|
| Accuracy | 73.92% | 62.74% | 57.81% |
| Balanced accuracy | 50.74% | 32.61% | 26.21% |
| Macro F1 | 47.95% | 22.94% | 21.63% |
| DF recall | 0.00% | 0.00% | 0.00% |
| DF F1 | 0.00% | 0.00% | 0.00% |
| DF predicted | 0 | 0 | 0 |
| Selected epoch | 9 | 9 | 3 |

E5 validation macro F1 24.55%, E6 21.36%. Neither generated training set contained internal exact duplicates or constant images (not a training-image memorization check). Neither TSTR classifier predicted DF. CVAE transferred better on aggregate metrics, but both synthetic-only models underperformed E1. E2 classical augmentation remains the strongest observed classifier; E3 CVAE remains the stronger generative augmentation arm for DF detection. No additional model training is planned.

## 8. Local application verification and remaining work

The [frontend README](README_frontend_update.md#local-research-demonstration) covers setup and the French interface. Both Vite servers proxy `/api` to FastAPI on port 8000. The UI checks availability in the background and offers a retry on failure.

- TypeScript and the production build passed. Chrome checks covered comparison with seed 42, invalid image counts, downloads, results, methodology and mobile layout.
- The preview proxy returned HTTP 200 for classes, metrics and generation. CVAE and cGAN V2.1 each produced four valid 64 × 64 RGB PNGs for DF with seed 42.
- All five reported scores for each of E1–E6 matched the test comparison CSVs after rounding to two decimal places.

1. Review tracked grids and sample-level exports before redistribution.
2. Review and commit frontend source, lockfile and documentation; keep checkpoints, data, generated archives and node_modules outside Git.
3. Complete the French scientific report, architecture diagrams, demonstration video and oral-defense preparation. Include failed GAN V1, its correction, all six experimental arms, memorization audit and TSTR limitations. Internal deadline December 15, 2026, 23:59; official deadline December 18, 2026.

## 9. Limitations to retain in report

Official splits may contain different images of the same lesion; single seed; 23 test DF cases; augmented arms have slightly more batches; weak class fidelity; low resolution; VAE blur and GAN artifacts; shortlist-based SSIM; historical CNN feature bias; no privacy guarantee and no clinical validity. TSTR used real validation for checkpoint selection and reused the same test split; neither classifier predicted DF. The full training-image memorization audit covered only the original DF candidates, not all TSTR images. Use the observed result rather than claiming that synthetic augmentation outperformed classical augmentation.
