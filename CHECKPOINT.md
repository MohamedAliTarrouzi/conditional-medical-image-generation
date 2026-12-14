# MedGen AI — Progress Checkpoint

**Last updated:** December 14, 2026
**Internal deadline:** December 15, 2026, 23:59
**Official deadline:** December 18, 2026

## 1. Project status

| Phase | Status |
|---|---|
| Repository initialization | Completed |
| DermaMNIST+ 64 × 64 dataset preparation | Completed |
| EDA and preprocessing | Completed |
| CNN baseline | Trained; final test pending |
| CVAE | Trained; quality evaluation pending |
| Conditional DCGAN | Attempt 1 completed; failed convergence |
| cGAN attempt 2 | Pending |
| Synthetic augmentation | Pending |
| Classifier comparison | Pending |
| TSTR | Pending |
| Memorization analysis | Pending |
| React + FastAPI | Pending |
| Report and demonstration | Pending |

## 2. Recorded results

### CNN baseline
- 10 epochs; best epoch 3 by validation macro F1.
- Validation accuracy: 71.09%.
- Validation macro F1: 0.3803.
- Validation balanced accuracy: 38.28%.
- Dermatofibroma (DF) validation recall and F1: 0.
- Training duration: 21.95 seconds.

### CVAE
- 30 epochs; best epoch 24.
- Validation macro loss: 58.37176.
- Training duration: 66.9 seconds.
- 35 generated samples across seven requested classes.
- Stable training; recognizable but blurry lesion-like structures. Class consistency and memorization remain unverified.

### Conditional DCGAN — Attempt 1
- Training completed: 50/50 epochs in 3 min 39 s.
- Reported final D(real): approximately 100%; D(fake): approximately 0%.
- Generated samples resemble colored noise, with no clear lesion structure or class-dependent differences.
- Generator loss reportedly approaches zero despite discriminator rejection of fake samples.
- Conclusion: failed convergence; do not use these samples for augmentation.
- Preserve this experiment as evidence of GAN training instability.

## 3. cGAN diagnosis and attempt 2

A suspected issue is switching the discriminator to evaluation mode during the generator update while it contains BatchNorm layers. This changes normalization behavior; it is a hypothesis, not a confirmed root cause.

Proposed diagnostic change during generator optimization:

```python
D.requires_grad_(False)
D.train()
# Compute generator loss and backpropagate through D.
# Do not step the discriminator optimizer here.
# Restore D.requires_grad_(True) before its next update.
```

Note: BatchNorm running statistics still update in training mode even when parameters are frozen. Verify this behavior is appropriate. Inspect generator targets (real/ones for non-saturating BCE), logits versus sigmoid and loss compatibility, gradient flow, detach placement, image normalization, and metric calculation. A near-zero generator BCE loss with near-zero D(fake) would be inconsistent if measured on the same logits with real targets.

- [ ] Preserve attempt 1 notebook, metrics, figures and weights.
- [ ] Create a separate attempt 2 notebook or version.
- [ ] Initialize both models and optimizers from scratch.
- [ ] Keep other settings fixed initially for a controlled comparison.
- [ ] Run a proposed 5–10 epoch diagnostic with fixed noise and class labels.
- [ ] Inspect samples, losses, discriminator scores and generator gradients.
- [ ] If learning is credible, extend to 50 epochs; otherwise investigate normalization and training balance.
- [ ] Save attempt 2 under `results/cgan_v2_results/`.

## 4. Artifacts and backups

Reported committed artifacts include `src/models/cgan.py`, `notebooks/04_cgan_training.ipynb`, `cgan_history.csv`, `cgan_learning_curves.png` and `cgan_generated_samples.png`.

The backup checklist was reported complete, but local files and Kaggle saved outputs have not been independently verified. Confirm `cgan_results.zip`, `cgan_final.pth`, `cgan_latest.pth`, `cnn_best.pth` and `cvae_best.pth` are accessible before relying on them. Keep large weights outside Git.

## 5. Remaining experimental protocol

| ID | Classifier training data |
|---|---|
| E1 | Real only |
| E2 | Real + classical DF augmentation |
| E3 | Real + CVAE-generated DF |
| E4 | Real + cGAN-generated DF (only if usable) |
| E5 | CVAE synthetic only (TSTR) |
| E6 | cGAN synthetic only (TSTR, conditional on quality) |

Use equal added DF counts for E2–E4 (initially 100% of original DF count), consistent classifier settings, validation-based model selection, and the untouched real test set for final evaluation. Report macro F1, balanced accuracy, accuracy, per-class metrics and DF recall/F1. Perform exact-duplicate and nearest-neighbor checks with SSIM or feature distances. These checks cannot guarantee privacy.

## 6. Technical decisions

- Dermoscopy only: DermaMNIST+ 64 × 64 RGB, seven classes; DF label 3.
- Official train/validation/test splits preserved; possible lesion-level overlap is a limitation.
- PyTorch, Kaggle GPU T4, CNN, CVAE and Conditional DCGAN.
- Inverse square-root weighted sampling for generative training.
- React + FastAPI demonstration; no U-Net in current scope.
- No CNN or CVAE retraining required at this stage (new comparative classifiers must still be trained).
- No clinical use or claims of synthetic image validity.

## 7. Priority on resumption

1. Diagnose and rerun cGAN without overwriting attempt 1.
2. Generate and screen synthetic samples; run E1–E3 and E4 only if justified.
3. Complete memorization checks and final real-test comparison.
4. Implement a minimal React + FastAPI demonstration using usable checkpoints.
5. Complete report and documentation; TSTR and extended metrics as time permits.

If cGAN remains unsuccessful, report the negative result transparently and continue the CVAE/classical augmentation comparison rather than claiming a successful GAN.
