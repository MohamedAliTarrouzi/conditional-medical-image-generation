# MedGen AI — Conditional Medical Image Generation

![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB)
![PyTorch](https://img.shields.io/badge/PyTorch-Deep%20Learning-EE4C2C)
![Kaggle](https://img.shields.io/badge/Kaggle-GPU%20Training-20BEFF)
![Status](https://img.shields.io/badge/Status-Experiments%20Complete-blue)

Academic Project 2 — Controlled Medical Image Generation

MedGen AI investigates whether class-conditioned synthetic dermoscopic images from a Conditional Variational Autoencoder (CVAE) or Conditional DCGAN (cGAN) can improve rare-class classification without simply reproducing training images.

**Research use only.** Synthetic images are not clinically validated and must not be used for diagnosis or treatment.

## Main findings — December 14, 2026

On the official 2,005-image real test split, both synthetic augmentation methods improved dermatofibroma (DF) recall and F1 relative to the matched real-only CNN. Classical augmentation performed best overall: 75.06% accuracy, 52.93% macro F1 and 21.74% DF recall. CVAE augmentation achieved 17.39% DF recall; cGAN augmentation achieved 4.35%. Both synthetic arms had lower macro F1 and balanced accuracy than the real-only arm. No exact or exact rotated/flipped training-image copies were detected among the 160 generated candidates. Synthetic-only training yielded macro F1 of 22.94% (CVAE) and 21.63% (cGAN), with no DF predictions from either model. These are single-seed experimental findings, not clinical or privacy guarantees.

## Objectives

- Train a CNN baseline on real dermoscopic images.
- Compare CVAE and conditional DCGAN image generation.
- Evaluate synthetic augmentation for DF against real-only and classical augmentation controls.
- Assess diversity, conditioning sensitivity and potential memorization.
- Evaluate Train Synthetic, Test Real (TSTR).
- Build a React + FastAPI demonstration for generating and downloading labeled synthetic images.

## Dataset

[DermaMNIST](https://medmnist.com/) from MedMNIST+, derived from HAM10000.

| Property | Value |
|---|---|
| Modality | Dermoscopy |
| Resolution | 64 × 64 RGB |
| Total | 10,015 |
| Training | 7,007 |
| Validation | 1,003 |
| Test | 2,005 |
| Classes | 7 |
| Target minority class | Dermatofibroma (DF, label 3) |

| Label | Abbreviation | Class | Training count |
|---:|---|---|---:|
| 0 | AKIEC | Actinic keratoses and intraepithelial carcinoma | 228 |
| 1 | BCC | Basal cell carcinoma | 359 |
| 2 | BKL | Benign keratosis-like lesions | 769 |
| 3 | DF | Dermatofibroma | 80 |
| 4 | MEL | Melanoma | 779 |
| 5 | NV | Melanocytic nevi | 4,693 |
| 6 | VASC | Vascular lesions | 99 |

DF represents 1.14% of the training set; the validation and test sets contain 12 and 23 DF images respectively.

![Training class distribution](../results/cnn_baseline_results/class_distribution.png)

## Methodology

```mermaid
flowchart TD
 A[DermaMNIST] --> B[Training split]
 A --> C[Validation split]
 A --> D[Real test split]
 B --> E[Real-only E1]
 B --> F[CVAE]
 B --> G[Conditional DCGAN]
 B --> H[Classical DF augmentation E2]
 F --> I[Real + CVAE DF E3]
 G --> J[Quality screening]
 J --> K[Real + cGAN DF E4]
 E --> L[Classifier comparison]
 H --> L
 I --> L
 K --> L
 C --> L
 D --> L
 F --> M[Memorization audit]
 G --> M
 F --> N[Synthetic-only E5]
 G --> O[Synthetic-only E6]
 N --> P[TSTR evaluation]
 O --> P
 C --> P
 D --> P
```

Generative models are trained on the official training split. CVAE checkpoint selection uses validation data. CNN checkpoints are selected by validation macro F1 (earliest epoch on ties in the comparative runs). Test data are loaded after classifier selection in notebooks 06 and 08. TSTR uses the same test split previously evaluated in E1–E4; it is exploratory, not an independent new holdout.

| Model | Architecture / role |
|---|---|
| CNN | Four convolutional blocks, global average pooling, dropout 0.3, seven logits |
| CVAE | Conditional convolutional encoder/decoder, one-hot labels, Gaussian latent space, MSE + KL (beta = 1) |
| Conditional DCGAN | One-hot conditioned generator and discriminator; BCEWithLogitsLoss; Tanh generator output |

Inverse square-root frequency sampling with replacement is used for generative training. The CNN uses unweighted cross-entropy. All generated candidates are converted to RGB uint8; classifier inputs are divided by 255.

| Hyperparameter | CNN | CVAE | cGAN V2.1 |
|---|---:|---:|---:|
| Epochs | 10 | 30 | 50 |
| Batch size | 64 | 64 | 64 |
| Learning rate | 0.001 | 0.001 | 0.0002 |
| Latent dimension | — | 128 | 128 |
| Optimizer | Adam | Adam | Adam (betas 0.5, 0.999) |
| Training seed | 42 | 42 | 42 |
| Native image range | [0, 1] | [0, 1] | [-1, 1] |

## Experimental protocol

| ID | Classifier training data | Total | DF | Status |
|---|---|---:|---:|---|
| E1 | Real only, matched fresh CNN | 7,007 | 80 | Complete |
| E2 | Real + classical DF | 7,087 | 160 | Complete |
| E3 | Real + CVAE DF | 7,087 | 160 | Complete |
| E4 | Real + cGAN V2.1 DF | 7,087 | 160 | Complete |
| E5 | CVAE synthetic only | 7,007 | 80 | Complete |
| E6 | cGAN V2.1 synthetic only | 7,007 | 80 | Complete |

E2–E4 each add exactly 80 DF images (100% of the original DF count), without changing other classes, validation or test data. Classical augmentation uses flips and small rotations with reflect padding. The original CNN checkpoint is evaluated separately as `E1_original`, not mixed into the controlled comparison. The TSTR design matches all seven real training class counts and uses the same CNN settings and real validation selection, but synthetic images only for classifier optimization.

## Results

### Historical CNN and CVAE

The original CNN trained for 10 epochs; epoch 3 was selected by validation macro F1 (38.03%). Validation accuracy was 71.09%, balanced accuracy 38.28%, and DF recall/F1 zero. Its final real-test accuracy is 71.12%, macro F1 39.03% and balanced accuracy 39.41%.

The CVAE trained for 30 epochs; epoch 24 was selected (validation macro loss 58.37176). Preliminary samples were lesion-like but blurry. Its output is in [0, 1] via Sigmoid.

![CNN learning curves](../results/cnn_baseline_results/cnn_learning_curves.png)
![CVAE learning curves](../results/cvae_results/cvae_learning_curves.png)
![CVAE generated samples](../results/cvae_results/cvae_generated_samples.png)

### Conditional DCGAN correction

| Run | Epochs | Final G loss | Final D loss | D(real) | D(fake) | Outcome |
|---|---:|---:|---:|---:|---:|---|
| V1 | 50 | Approx. 0 (reported) | — | Approx. 100% | Approx. 0% | Failed convergence; excluded |
| V2 | 10 | 1.2597 | 0.6283 | 56.90% | 43.18% | Diagnostic improvement |
| V2.1 | 50 | 1.1705 | 0.6163 | 56.28% | 43.64% | Used for E4 |

The corrected runs keep the BatchNorm-containing discriminator in training mode during generator optimization while freezing its parameters. Running statistics still update. Additional diagnostics distinguish D(fake) during discriminator and generator updates and track generator gradient norms. V2.1 ended with D(fake) during G update of 33.63% and generator gradient norm 6.5071. The improvement is consistent with the correction but does not establish a unique causal explanation. V2.1 has visible checkerboard artifacts and limited class specificity.

![cGAN V2.1 learning curves](../results/cgan_v2.1_results/cgan_learning_curves.png)
![cGAN V2.1 generated samples](../results/cgan_v2.1_results/cgan_generated_samples.png)

### Synthetic candidate generation

All three 80-image candidate groups passed basic nonconstant/duplicate checks. Synthetic labels indicate the requested condition, not verified pathology.

| Metric | Classical | CVAE | cGAN |
|---|---:|---:|---:|
| Added DF candidates | 80 | 80 | 80 |
| Exact train matches | 0 | 0 | 0 |
| Within-group duplicate excess | 0 | 0 | 0 |
| Constant images | 0 | 0 | 0 |
| Across-sample pixel standard deviation | 0.1068 | 0.0940 | 0.1087 |

Using fixed latent vectors, the mean absolute pixel difference across six non-DF conditions relative to DF was 1.77% for CVAE and 6.80% for cGAN (normalized pixel range). This reflects conditioning sensitivity, not verified class fidelity.

See [quality summary](../results/synthetic_generation_results/quality_summary.csv) and [conditioning probe](../results/synthetic_generation_results/conditioning_sensitivity.csv).

### Classification on the official real test set

| Metric | E1 real only | E2 classical | E3 CVAE | E4 cGAN |
|---|---:|---:|---:|---:|
| Accuracy | 73.92% | **75.06%** | 73.17% | 73.77% |
| Balanced accuracy | 50.74% | **51.76%** | 45.40% | 46.11% |
| Macro F1 | 47.95% | **52.93%** | 47.47% | 45.66% |
| DF precision | 0.00% | **20.00%** | 16.67% | 5.00% |
| DF recall | 0.00% | **21.74%** | 17.39% | 4.35% |
| DF F1 | 0.00% | **20.83%** | 17.02% | 4.65% |
| True-positive DF / 23 | 0 | 5 | 4 | 1 |
| Selected epoch | 9 | 5 | 4 | 5 |

![Real-test classifier comparison](../results/classification_evaluation_results/test_comparison.png)
![Confusion matrices](../results/classification_evaluation_results/test_confusion_matrices.png)

Classical augmentation improved all principal metrics relative to E1. CVAE improved DF recall by 17.39 percentage points, with macro F1 down 0.48 points and balanced accuracy down 5.34 points. cGAN improved DF recall by 4.35 points, with macro F1 down 2.29 points and balanced accuracy down 4.64 points. These differences do not establish robust superiority across seeds or clinical usefulness.

See [test comparison](../results/classification_evaluation_results/test_comparison.csv), [per-class metrics](../results/classification_evaluation_results/per_class_metrics.csv) and [evaluation manifest](../results/classification_evaluation_results/evaluation_manifest.json).

### Memorization and class fidelity audit

Compared 80 candidates from each augmentation method and 12 real validation DF controls against all 7,007 training images and separately against the 80 real training DF images. Nearest pixel RMSE and CNN cosine distance are exhaustive within each reference pool. SSIM is the maximum among the union of the top 10 pixel and top 10 feature neighbors, not an exhaustive maximum.

Full training reference pool:

| Metric | Classical | CVAE | cGAN | Real val DF |
|---|---:|---:|---:|---:|
| Exact training matches | 0 | 0 | 0 | 0 |
| Exact rotation/flip matches | 0 | 0 | 0 | 0 |
| Within-group duplicate images | 0 | 0 | 0 | 0 |
| Median nearest pixel RMSE | 0.0588 | 0.0587 | 0.0801 | 0.0540 |
| Median nearest CNN cosine distance | 0.0024 | 0.0167 | 0.0175 | 0.0035 |
| Median shortlisted maximum SSIM | 0.6597 | 0.7777 | 0.3650 | 0.6660 |
| Maximum shortlisted SSIM | 0.9063 | 0.8839 | 0.5120 | 0.8731 |
| DF nearest-feature neighbor fraction | 97.50% | 7.50% | 6.25% | 25.00% |

For the DF-only reference pool, median shortlisted SSIM was 0.6580 (classical), 0.7425 (CVAE), 0.3602 (cGAN) and 0.6658 (validation DF). No exact memorization was found in the tested synthetic samples. High CVAE SSIM may be influenced by smooth generated outputs; cGAN artifacts may reduce SSIM. Low synthetic DF nearest-feature rates suggest limited class fidelity but are affected by class imbalance and the historical CNN embedding.

![Similarity distributions](../results/memorization_analysis_results/similarity_distributions_all_train.png)

See [memorization summary](../results/memorization_analysis_results/memorization_summary.csv) and [audit manifest](../results/memorization_analysis_results/memorization_manifest.json). The local Git index includes neighbor grids and sample-level CSVs. Review redistribution permissions before sharing them.

### Train Synthetic, Test Real (TSTR)

Notebook 08 trained a separate CNN on 7,007 newly generated images from each generator (E5: CVAE, E6: cGAN V2.1), matching the original seven-class training counts, including 80 requested DF images. The generators were frozen; shared fresh latent vectors used seed 46. CNN training used seed 42, the same 10-epoch protocol, and unweighted cross-entropy. Checkpoint selection used real validation macro F1; the real test set was not used to optimize the classifiers. Since the same real test set was already used for E1–E4, this is an exploratory comparison rather than an independent holdout.

| Real-test metric | E1 real only | E5 CVAE only | E6 cGAN only |
|---|---:|---:|---:|
| Accuracy | 73.92% | 62.74% | 57.81% |
| Balanced accuracy | 50.74% | 32.61% | 26.21% |
| Macro F1 | 47.95% | 22.94% | 21.63% |
| DF precision | 0.00% | 0.00% | 0.00% |
| DF recall | 0.00% | 0.00% | 0.00% |
| DF F1 | 0.00% | 0.00% | 0.00% |
| DF predicted / true positive | 0 / 0 | 0 / 0 | 0 / 0 |
| Selected epoch | 9 | 9 | 3 |

E5 and E6 had no internal exact duplicates or constant images among their respective 7,007 generated samples. This is not a memorization test against the training data. Both TSTR arms performed worse than E1 across the aggregate metrics. CVAE transferred better than cGAN on all three aggregate metrics, but neither predicted any DF samples. Synthetic-only training was insufficient to match real-data training under this protocol. These results do not establish a clinical capability, a causal explanation, or robustness across training seeds.

![TSTR test comparison](../results/tstr_evaluation_results/test_comparison.png)
![TSTR confusion matrices](../results/tstr_evaluation_results/test_confusion_matrices.png)

See [TSTR test metrics](../results/tstr_evaluation_results/test_comparison.csv), [per-class metrics](../results/tstr_evaluation_results/per_class_metrics.csv) and [TSTR manifest](../results/tstr_evaluation_results/tstr_manifest.json).

## Technology stack

Python, PyTorch, NumPy, pandas, matplotlib, scikit-learn, scikit-image; Kaggle GPU T4; Git/GitHub and VS Code. The French interface uses React, TypeScript, Vite, Tailwind CSS, Recharts and locally bundled DM Sans. FastAPI serves inference and recorded metrics.

## Repository structure

```text
conditional-medical-image-generation/
├── README.md
├── CHECKPOINT.md
├── requirements.txt
├── .gitignore
├── notebooks/
│   ├── 01_dataset_initialization.ipynb
│   ├── 02_baseline_classifier.ipynb
│   ├── 03_cvae_training.ipynb
│   ├── 04_cgan_training.ipynb
│   ├── 04b_cgan_training_v2.ipynb
│   ├── 04c_cgan_training__v2.1.ipynb
│   ├── 05_synthetic_generation.ipynb
│   ├── 06_classification_evaluation.ipynb
│   ├── 07_memorization_analysis.ipynb
│   └── 08_tstr_evaluation.ipynb
├── src/models/
│   ├── classifier.py
│   ├── cvae.py
│   └── cgan.py
├── results/
│   ├── cnn_baseline_results/
│   ├── cvae_results/
│   ├── cgan_results/
│   ├── cgan_v2_results/
│   ├── cgan_v2.1_results/
│   ├── synthetic_generation_results/
│   ├── classification_evaluation_results/
│   ├── memorization_analysis_results/
│   └── tstr_evaluation_results/
├── checkpoints/                  # private, ignored by Git
├── frontend/                     # React + TypeScript source
├── backend/                      # FastAPI inference
└── report/                        # planned
```

## Getting started

### Kaggle (recommended)

Attach the required private datasets to each notebook, enable GPU T4, and run all cells. The notebooks locate files recursively under `/kaggle/input/`.

| Dataset | Contents | Used by |
|---|---|---|
| [medgen-ai-dermamnist-64](https://www.kaggle.com/datasets/mat748/medgen-ai-dermamnist-64) | `dermamnist_64.npz` | Training and evaluation |
| [medgen-ai-checkpoints](https://www.kaggle.com/datasets/mat748/medgen-ai-checkpoints) | `cnn_best.pth`, `cvae_best.pth`, `cgan_v2.1_final.pth` | 05, 06, 07, 08 |
| [medgen-ai-synthetic-data](https://www.kaggle.com/datasets/mat748/medgen-ai-synthetic-data) | `augmentation_candidates.npz` (240 images) | 06, 07 |

Save notebook versions and download result archives before stopping sessions. The candidate NPZ SHA-256 is `0e80721f57ea3d323a7d7c55e09b1f8bd79238a6622825be36d68aa340cc1ea5`, verified across notebooks 05–07.

### Local environment

```bash
git clone https://github.com/MohamedAliTarrouzi/conditional-medical-image-generation.git
cd conditional-medical-image-generation
python -m venv .venv
```

Activate on Windows PowerShell with `.venv\Scripts\Activate.ps1` or on Linux/macOS with `source .venv/bin/activate`, then run `python -m pip install -r requirements.txt`. Download data through the authorized private Kaggle dataset or official MedMNIST source. Local training requires adapting Kaggle paths and installing an appropriate PyTorch build.

### Checkpoints and private artifacts

Keep the three original model weights and `E1_best.pth` through `E6_best.pth` in private storage. Preserve all original ZIP archives. Do not commit model weights, raw datasets, augmentation NPZs or real medical comparison grids. Review notebook outputs before public redistribution.

## Local research demonstration

Place the private weights `cvae_best.pth` (epoch 24) and `cgan_v2.1_final.pth` (epoch 50) in `checkpoints/` at the repository root. Check that your working copy includes `frontend/package.json` and `frontend/package-lock.json`. The frontend files were still untracked on December 15, 2026.

In terminal 1, from the repository root with the existing virtual environment active:

```bash
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

In terminal 2, with Node.js 20.19+ (22 LTS recommended):

```bash
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The Vite proxy forwards `/api` requests to FastAPI. Swagger documentation is at http://127.0.0.1:8000/docs. Run `npm run build` in `frontend/` to verify the production build. Use `npm run preview` to serve the build at http://127.0.0.1:4173.

### Check the French interface

1. In **Générateur**, select **Comparer**, DF, one image per model and seed 42. Choose **Générer et comparer**. Both galleries should show seed 42.
2. Download a PNG and select **Métadonnées**. Check the 64 × 64 image and the two model entries in the JSON file.
3. In **Résultats**, check E1–E6, the memorization audit and conditioning sensitivity. These scores come from completed experiments. **Méthodologie** describes the dataset and protocol.

**Verified locally on December 15, 2026.** Type checking and the production build passed. Chrome tests covered the French interface, comparison, PNG and JSON downloads, navigation and narrow layouts. Both models also returned four valid 64 × 64 RGB PNGs each through the preview proxy. All 30 E1–E6 API scores matched the saved test CSVs to two decimal places.

## Roadmap

- [x] Dataset preparation and EDA.
- [x] Historical CNN baseline and CVAE training.
- [x] Conditional DCGAN V1, V2 diagnostic and V2.1 training.
- [x] Private checkpoint storage and matched candidate generation.
- [x] E1–E4 classifier comparison on the official real test set.
- [x] Exact-duplicate and nearest-neighbor memorization audit.
- [x] E5–E6 TSTR.
- [x] FastAPI inference with both private checkpoints.
- [x] React + TypeScript integration and local browser checks.
- [ ] Final report and demonstration video.

**Next step:** review the untracked frontend files for inclusion in Git, then complete the report and demonstration. Internal deadline: December 15, 2026, 23:59; official deadline: December 18, 2026. See [project checkpoint](CHECKPOINT_frontend_update.md).

## Limitations and ethics

- Official splits are not guaranteed lesion-disjoint; possible lesion-level overlap limits conclusions.
- Only one seed and 23 real test DF cases; one correct DF prediction changes recall by 4.35 percentage points.
- Augmented arms have slightly more optimization batches than E1. An oversampling-only control and additional seeds would strengthen the comparison.
- Synthetic labels are requested conditions, not medically confirmed classes. Pixel-based conditioning sensitivity is not class fidelity.
- SSIM is shortlist-based; CNN features are biased by a historical classifier and class imbalance. Twelve real validation controls are a small comparator. Exact-duplicate and similarity checks cannot guarantee privacy or rule out near-copying.
- Low resolution, CVAE blur and cGAN checkerboard artifacts constrain quality. The test split has been evaluated and must not be used to tune subsequent experiments.
- TSTR uses real validation for model selection, a matched imbalanced class distribution, and the previously evaluated real test set. The 7,007-image sets were checked for internal duplicates, but the training-image memorization audit covered only the original 80 DF samples per generator.
- Research only; no clinical validity is claimed.

Future work: lesion-disjoint splits, multiple seeds, oversampling control, more robust class-consistency measures, additional augmentation ratios, higher resolution and optional spatial conditioning if lesion annotations exist. U-Net is outside the current scope.

## References and licensing

- [MedMNIST documentation](https://medmnist.com/) and [official library](https://github.com/MedMNIST/MedMNIST).
- Yang et al., MedMNIST v2, Scientific Data (2023). [DOI](https://doi.org/10.1038/s41597-022-01721-8).
- Tschandl et al., HAM10000, Scientific Data (2018). [DOI](https://doi.org/10.1038/sdata.2018.161).

Respect the underlying dataset's CC BY-NC 4.0 terms, attribution and non-commercial restrictions. The MedMNIST Python library is Apache-2.0. The project's own code license is not specified here.
